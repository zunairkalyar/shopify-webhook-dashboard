// Minimal WhatsApp backend using Baileys
// Endpoints:
//  - GET /status      -> connection and user info
//  - GET /qr          -> latest QR as data URL (poll until connected)
//  - POST /send       -> { jid or phone, text }

import express from 'express';
import cors from 'cors';
import pino from 'pino';
import qrcode from 'qrcode';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { makeWASocket, DisconnectReason, useMultiFileAuthState, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import { initDb, upsertShop, deleteShop as deleteShopDb, listShops, getShop, createCampaign, listCampaigns, getCampaign, updateCampaignFields, insertOrderEvent, upsertOrderState, getOrderState, listOrderEvents, getLatestOrderState } from './db.js';
import { alertWarn, alertError, startSlaMonitor, recordEventOutcome } from './alerts.js';

const PORT = process.env.WA_SERVER_PORT || 4000;
const app = express();
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

// Restrictive CORS if origin configured, else fallback to permissive for local dev
const allowedOrigin = process.env.WA_CORS_ORIGIN;
app.use(cors({
  origin: allowedOrigin ? [allowedOrigin] : true,
  credentials: true
}));
// Limit JSON body size to prevent abuse
app.use(express.json({ limit: process.env.JSON_LIMIT || '1mb' }));

// Use a raw body parser specifically for Shopify webhooks so we can verify HMAC
app.use('/webhooks/shopify', express.raw({ type: '*/*', limit: process.env.RAW_LIMIT || '1mb' }));

// Simple in-memory rate limiter (per-IP)
const rateMap = new Map();
const RATE_WINDOW_MS = Number(process.env.RATE_WINDOW_MS || 10000); // 10s
const RATE_MAX = Number(process.env.RATE_MAX || 30); // 30 req/10s per IP by default
function rateLimit(req, res, next) {
  try {
    const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    let entry = rateMap.get(ip);
    if (!entry) { entry = { ts: now, count: 0 }; rateMap.set(ip, entry); }
    if (now - entry.ts > RATE_WINDOW_MS) { entry.ts = now; entry.count = 0; }
    entry.count += 1;
    if (entry.count > RATE_MAX) {
      return res.status(429).json({ error: 'Too many requests' });
    }
  } catch {}
  next();
}

let sock = null;
let lastQR = null;
let connectionStatus = { state: 'init' };
let user = null;

// SSE clients registry
const sseClients = new Set();
function sseBroadcast(event, data) {
  const payload = `event: ${event}\n` + `data: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try { res.write(payload); } catch {}
  }
}
// keepalive pings
setInterval(() => sseBroadcast('ping', { t: Date.now() }), 25000);

async function startBaileys() {
  const { state, saveCreds } = await useMultiFileAuthState('./wa_auth');
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    printQRInTerminal: false,
    auth: state,
    logger
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;
    if (qr) {
      try {
        lastQR = await qrcode.toDataURL(qr);
      } catch (e) {
        logger.error({ err: e }, 'Failed to generate QR');
      }
    }
    if (connection) {
      connectionStatus.state = connection;
      sseBroadcast('wa:status', { status: connectionStatus.state });
    }
    if (connection === 'close') {
      const shouldReconnect = (lastDisconnect?.error?.output?.statusCode ?? 0) !== DisconnectReason.loggedOut;
      logger.warn({ shouldReconnect }, 'connection closed');
      try { await alertWarn('WhatsApp connection closed', { shouldReconnect }); } catch {}
      if (shouldReconnect) {
        startBaileys().catch((e) => logger.error(e));
      }
    } else if (connection === 'open') {
      lastQR = null;
      user = sock?.user || null;
      logger.info({ user }, 'WhatsApp connected');
      sseBroadcast('wa:status', { status: 'open', user });
    }
  });

  sock.ev.on('creds.update', saveCreds);
}

app.get('/health', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ ok: true });
});
// Liveness and readiness endpoints
app.get('/health/live', (req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});
app.get('/health/ready', (req, res) => {
  res.json({ ok: true, wa: connectionStatus.state });
});

app.get('/status', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({ status: connectionStatus.state, user });
});

app.get('/qr', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (connectionStatus.state === 'open') {
    return res.json({ connected: true, user });
  }
  if (!lastQR) {
    return res.status(202).json({ connected: false, qr: null });
  }
  res.json({ connected: false, qr: lastQR });
});

app.post('/send', rateLimit, async (req, res) => {
  try {
    const { jid, phone, text } = req.body || {};
    if (!sock) return res.status(500).json({ error: 'WhatsApp not initialized' });
    if (connectionStatus.state !== 'open') return res.status(409).json({ error: 'Not connected' });
    if (!text || typeof text !== 'string' || text.trim().length === 0) return res.status(400).json({ error: 'text is required' });

    let to = jid;
    if (!to && phone) {
      const digits = String(phone).replace(/[^0-9]/g, '');
      if (digits.length < 8) return res.status(400).json({ error: 'phone looks invalid' });
      to = `${digits}@s.whatsapp.net`;
    }
    if (!to) return res.status(400).json({ error: 'Provide jid or phone' });

    const resp = await sock.sendMessage(to, { text: String(text) });
    res.json({ ok: true, messageId: resp?.key?.id, to });
  } catch (e) {
    logger.error({ err: e }, 'send failed');
    res.status(500).json({ error: e?.message || 'unknown error' });
  }
});

// In-memory store for recent Shopify webhook events
const recentEvents = [];
const EVENTS_MAX = 200;
const eventsLogPath = path.join(process.cwd(), 'shopify_events.log');
const MAX_LOG_BYTES = 2 * 1024 * 1024; // 2MB

function verifyShopifyHmac(rawBody, hmacHeader, secret) {
  if (!hmacHeader || !secret) return false;
  try {
    const digest = crypto
      .createHmac('sha256', secret)
      .update(rawBody, 'utf8')
      .digest('base64');
    const a = Buffer.from(digest);
    const b = Buffer.from(hmacHeader);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

app.get('/webhooks/shopify/config', (req, res) => {
  const allowed = (process.env.SHOPIFY_ALLOWED_TOPICS || '').split(',').map(s => s.trim()).filter(Boolean);
  res.json({ secretSet: Boolean(process.env.SHOPIFY_WEBHOOK_SECRET), allowedTopics: allowed });
});

app.get('/webhooks/shopify/ping', (req, res) => {
  res.json({ ok: true });
});

app.get('/webhooks/shopify/events', (req, res) => {
  const limit = Math.max(1, Math.min( Number(req.query.limit) || 50, EVENTS_MAX));
  res.set('Cache-Control', 'no-store');
  res.json(recentEvents.slice(-limit).reverse());
});

app.post('/webhooks/shopify/clear', (req, res) => {
  recentEvents.length = 0;
  try { fs.writeFileSync(eventsLogPath, ''); } catch {}
  res.json({ ok: true });
});

// ---------------- Shopify OAuth + Auto Webhook Registration (MVP) ----------------
const oauthStates = new Map(); // state -> ts
const connectedShops = new Map(); // shopDomain -> { accessToken, ts }
// SQLite store init
const SQLITE_PATH = process.env.SQLITE_PATH || path.join(process.cwd(), 'server', 'data.sqlite');
await initDb(SQLITE_PATH);
startSlaMonitor();

function makeQuery(params) {
  return new URLSearchParams(params).toString();
}

function verifyShopifyOAuthHmac(params, secret) {
  const hmac = params.get('hmac');
  if (!hmac || !secret) return false;
  const sorted = [...params.entries()]
    .filter(([k]) => k !== 'hmac' && k !== 'signature')
    .sort(([a],[b]) => a.localeCompare(b));
  const msg = sorted.map(([k,v]) => `${k}=${v}`).join('&');
  const digest = crypto.createHmac('sha256', secret).update(msg).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(digest, 'utf8'), Buffer.from(hmac, 'utf8'));
}

async function registerShopWebhooks(shop, accessToken) {
  const base = `https://${shop}`;
  const topics = (process.env.SHOPIFY_ALLOWED_TOPICS || '').split(',').map(s => s.trim()).filter(Boolean);
  const addressBase = process.env.SHOPIFY_PUBLIC_BASE_URL || `http://localhost:${PORT}`;
  const version = process.env.SHOPIFY_API_VERSION || '2024-04';
  for (const topic of topics) {
    const address = `${addressBase}/webhooks/shopify/${topic}`;
    try {
      const res = await fetch(`${base}/admin/api/${version}/webhooks.json`, {
        method: 'POST',
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ webhook: { topic, address, format: 'json' } })
      });
      if (!res.ok) {
        const t = await res.text();
        logger.warn({ topic, status: res.status, body: t }, 'Webhook register failed');
      } else {
        logger.info({ topic, address }, 'Webhook registered');
      }
    } catch (e) {
      logger.error({ shop, topic, err: e }, 'Error registering webhook');
    }
  }
}

app.get('/shopify/install', (req, res) => {
  try {
    const shop = String(req.query.shop || '').trim();
    const apiKey = process.env.SHOPIFY_APP_KEY;
    const redirectUri = process.env.SHOPIFY_APP_REDIRECT_URL || `${process.env.SHOPIFY_PUBLIC_BASE_URL || `http://localhost:${PORT}`}/shopify/callback`;
    const scopes = process.env.SHOPIFY_APP_SCOPES || 'read_orders,write_orders,read_customers,write_customers,read_themes,read_products';
    if (!shop || !apiKey) return res.status(400).send('Missing shop or app key');
    const state = Math.random().toString(36).slice(2);
    oauthStates.set(state, Date.now());
    const url = `https://${shop}/admin/oauth/authorize?` + makeQuery({ client_id: apiKey, scope: scopes, redirect_uri: redirectUri, state });
    res.redirect(url);
  } catch (e) {
    logger.error({ err: e }, 'install error');
    res.status(500).send('Install error');
  }
});

app.get('/shopify/callback', async (req, res) => {
  try {
    const params = new URLSearchParams(req.url.split('?')[1] || '');
    const shop = params.get('shop');
    const code = params.get('code');
    const state = params.get('state');
    const apiKey = process.env.SHOPIFY_APP_KEY;
    const apiSecret = process.env.SHOPIFY_APP_SECRET;
    if (!shop || !code || !state) return res.status(400).send('Missing parameters');
    if (!oauthStates.has(state)) return res.status(400).send('Invalid state');
    oauthStates.delete(state);
    if (!verifyShopifyOAuthHmac(params, apiSecret)) return res.status(401).send('Invalid HMAC');

    // Exchange code for token
    const tokenRes = await fetch(`https://${shop}/admin/oauth/access_token`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: apiKey, client_secret: apiSecret, code })
    });
    if (!tokenRes.ok) {
      const t = await tokenRes.text();
      logger.error({ status: tokenRes.status, body: t }, 'Token exchange failed');
      return res.status(500).send('Token exchange failed');
    }
    const tokenJson = await tokenRes.json();
    const accessToken = tokenJson.access_token;
    connectedShops.set(shop, { accessToken, ts: Date.now() });
    upsertShop(shop, accessToken);
    logger.info({ shop }, 'Shop connected');

    // Auto-register webhooks
    await registerShopWebhooks(shop, accessToken);

    // Redirect back to app UI (Webhooks view)
    const ui = process.env.APP_UI_BASE_URL || (process.env.WA_CORS_ORIGIN || 'http://localhost:5173');
    res.redirect(`${ui}?view=Webhooks&shop=${encodeURIComponent(shop)}&connected=1`);
  } catch (e) {
    logger.error({ err: e }, 'callback error');
    res.status(500).send('Callback error');
  }
});

app.get('/shopify/shops', (req, res) => {
  const list = listShops();
  res.json(list);
});

// Optional: remove a shop connection (does not call Shopify APIs here)
app.post('/shopify/shops/delete', (req, res) => {
  try {
    const shop = String(req.query.shop || '').trim();
    if (!shop) return res.status(400).json({ error: 'shop required' });
    deleteShopDb(shop);
    connectedShops.delete(shop);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: 'failed' });
  }
});

app.post('/shopify/register', async (req, res) => {
  try {
    const shop = String(req.query.shop || '').trim();
    const rec = connectedShops.get(shop) || getShop(shop);
    if (!rec || !rec.accessToken) return res.status(404).json({ error: 'Shop not connected' });
    await registerShopWebhooks(shop, rec.accessToken);
    res.json({ ok: true });
  } catch (e) {
    logger.error({ err: e }, 'manual register error');
    res.status(500).json({ error: 'Failed' });
  }
});

const handleShopifyWebhook = async (req, res) => {
  try {
    const hmac = req.get('X-Shopify-Hmac-Sha256');
    const headerTopic = req.get('X-Shopify-Topic');
    const pathTopic = req.params?.topic ? String(req.params.topic) : undefined;
    const topic = headerTopic || pathTopic;
    const shop = req.get('X-Shopify-Shop-Domain');
    const secret = process.env.SHOPIFY_WEBHOOK_SECRET;
    const allowedTopics = (process.env.SHOPIFY_ALLOWED_TOPICS || '').split(',').map(s => s.trim()).filter(Boolean);

    const raw = req.body instanceof Buffer ? req.body.toString('utf8') : String(req.body || '');
    const verified = secret ? verifyShopifyHmac(raw, hmac, secret) : true; // allow unverified if no secret set

    let payload = null;
    try { payload = JSON.parse(raw); } catch { payload = { raw }; }

    const isAllowed = allowedTopics.length === 0 || (topic && allowedTopics.includes(topic));

    const entry = {
      ts: new Date().toISOString(),
      verified,
      topic,
      shop,
      allowed: isAllowed,
      payload
    };

    // Persist event with idempotency (hash)
    const hash = crypto.createHash('sha256').update(`${shop}|${topic}|${raw}`).digest('hex');
    const orderId = payload?.id || payload?.order_id || payload?.order?.id || null;
    const evId = insertOrderEvent({ shop, topic, orderId, eventTs: entry.ts, verified, allowed: isAllowed, hash, payload });

    // Projection: update order state if newer or missing (simple rules)
    if (evId && orderId) {
      const current = getOrderState(shop, String(orderId));
      const isNewer = !current || (current.last_event_ts || '') < entry.ts;
      if (isNewer) {
        let status = current?.status || 'Created';
        if (topic?.includes('orders/fulfilled')) status = 'Dispatched';
        if (topic?.includes('orders/cancelled')) status = 'Canceled';
        if (topic?.includes('orders/create')) status = 'Created';
        upsertOrderState({ shop, orderId: String(orderId), status, lastEventId: evId, lastEventTs: entry.ts, extras: { topic } });
        // emit order:update SSE
        sseBroadcast('order:update', { shop, orderId: String(orderId), status, lastEventTs: entry.ts });
      }
    }

    // Special handling: app uninstalled -> remove shop from DB
    if (topic === 'app/uninstalled' && shop) {
      try { deleteShopDb(shop); connectedShops.delete(shop); } catch {}
    }

    recentEvents.push(entry);
    if (recentEvents.length > EVENTS_MAX) recentEvents.splice(0, recentEvents.length - EVENTS_MAX);
    // broadcast over SSE
    sseBroadcast('shopify:event', entry);

    try {
      // rotate if too big
      if (fs.existsSync(eventsLogPath)) {
        const { size } = fs.statSync(eventsLogPath);
        if (size > MAX_LOG_BYTES) {
          const buf = fs.readFileSync(eventsLogPath);
          const slice = buf.slice(size - Math.min(size, MAX_LOG_BYTES / 2));
          fs.writeFileSync(eventsLogPath, slice);
        }
      }
      fs.appendFileSync(eventsLogPath, JSON.stringify(entry) + '\n');
    } catch {}

    // record for SLA
    recordEventOutcome({ verified, allowed: isAllowed, topic, shop });

    if (secret && !verified) {
      logger.warn({ topic, shop }, 'Shopify webhook HMAC verification failed');
      try { await alertWarn('Shopify webhook HMAC verification failed', { topic, shop }); } catch {}
      return res.status(401).send('HMAC validation failed');
    }
    if (isAllowed === false) {
      logger.warn({ topic, shop }, 'Shopify webhook blocked (topic not allowed)');
      try { await alertWarn('Shopify webhook blocked (topic)', { topic, shop }); } catch {}
    }

    // Respond quickly to Shopify
    res.status(200).send('OK');
  } catch (e) {
    logger.error({ err: e }, 'Shopify webhook handler error');
    res.status(500).send('Server error');
  }
};

// SSE endpoint
app.get('/sse', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\n` + `data: {"ok":true}\n\n`);
  sseClients.add(res);
  req.on('close', () => { sseClients.delete(res); });
});

// ---- Campaigns API (MVP)
const runningCampaigns = new Map(); // id -> { timer, tokens, lastRefill }

function startCampaignLoop(id) {
  // initialize bucket if not present
  if (!runningCampaigns.has(id)) {
    runningCampaigns.set(id, { timer: null, tokens: 0, lastRefill: Date.now() });
  }
  const loop = async () => {
    const state = runningCampaigns.get(id);
    const row = getCampaign(id);
    if (!row) { runningCampaigns.delete(id); return; }
    if (row.status !== 'running') { return; }
    const recipients = JSON.parse(row.recipients_json || '[]');
    const rate = Math.max(1, Number(row.rate_per_minute || 60));
    const burstCap = Math.max(1, Number(process.env.CAMPAIGN_MAX_BURST || 10));

    // Refill tokens based on elapsed time and rate per minute
    const now = Date.now();
    const elapsedMs = now - state.lastRefill;
    const refill = (elapsedMs / 60000) * rate; // tokens to add
    state.tokens = Math.min(burstCap, state.tokens + refill);
    state.lastRefill = now;

    // Send while we have tokens and recipients left
    let idx = row.current_index;
    let sent = row.sent;
    let failed = row.failed;
    while (state.tokens >= 1 && idx < recipients.length) {
      state.tokens -= 1;
      const phone = recipients[idx];
      try {
        const resp = await fetch(`http://localhost:${PORT}/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone, text: row.message }) });
        if (resp.ok) sent += 1; else failed += 1;
      } catch (e) {
        failed += 1;
      }
      idx += 1;
    }

    // Persist progress
    updateCampaignFields(id, { sent, failed, current_index: idx });

    // If finished, mark completed and stop
    if (idx >= recipients.length) {
      updateCampaignFields(id, { status: 'completed' });
      runningCampaigns.delete(id);
      return;
    }

    // Schedule next tick
    const nextTickMs = 1000; // 1s resolution
    state.timer = setTimeout(loop, nextTickMs);
    runningCampaigns.set(id, state);
  };

  // kick off
  const st = runningCampaigns.get(id);
  if (st && !st.timer) {
    st.timer = setTimeout(loop, 0);
    runningCampaigns.set(id, st);
  }
}

app.get('/campaigns', (req, res) => {
  res.json(listCampaigns());
});

app.post('/campaigns', async (req, res) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const message = String(body.message || '').trim();
    const recipients = Array.isArray(body.recipients) ? body.recipients : [];
    const ratePerMinute = Math.max(1, Number(body.ratePerMinute || 60));
    if (!name || !message || recipients.length === 0) return res.status(400).json({ error: 'name, message, recipients required' });
    const id = createCampaign({ name, message, recipients, ratePerMinute });
    res.json({ ok: true, id });
  } catch (e) {
    res.status(500).json({ error: 'create failed' });
  }
});

app.post('/campaigns/:id/start', (req, res) => {
  const id = Number(req.params.id);
  const row = getCampaign(id);
  if (!row) return res.status(404).json({ error: 'not found' });
  if (row.status === 'running') return res.json({ ok: true });
  updateCampaignFields(id, { status: 'running', started_at: new Date().toISOString() });
  startCampaignLoop(id);
  res.json({ ok: true });
});

app.post('/campaigns/:id/pause', (req, res) => {
  const id = Number(req.params.id);
  const row = getCampaign(id);
  if (!row) return res.status(404).json({ error: 'not found' });
  if (runningCampaigns.has(id)) { clearTimeout(runningCampaigns.get(id)); runningCampaigns.delete(id); }
  updateCampaignFields(id, { status: 'paused' });
  res.json({ ok: true });
});

app.post('/webhooks/shopify', rateLimit, handleShopifyWebhook);
app.post('/webhooks/shopify/:topic(*)', rateLimit, handleShopifyWebhook);

// Orders events API (basic): fetch by orderId, latest first
app.get('/orders/events', (req, res) => {
  try {
    const orderId = String(req.query.orderId || '').trim();
    const limit = Math.max(1, Math.min(Number(req.query.limit) || 50, 200));
    const offset = Math.max(0, Math.min(Number(req.query.offset) || 0, 1000000));
    const shop = req.query.shop ? String(req.query.shop) : undefined;
    if (!orderId) return res.status(400).json({ error: 'orderId required' });
    const rows = listOrderEvents({ orderId, shop, limit, offset });
    const data = rows.map(r => ({
      id: r.id,
      shop: r.shop,
      topic: r.topic,
      orderId: r.orderId,
      eventTs: r.eventTs,
      verified: !!r.verified,
      allowed: !!r.allowed,
      hash: r.hash,
      payload: (() => { try { return JSON.parse(r.payloadJson); } catch { return null; } })(),
      createdAt: r.createdAt,
    }));
    const nextOffset = rows.length === limit ? offset + limit : null;
    res.json({ orderId, count: data.length, events: data, nextOffset });
  } catch (e) {
    res.status(500).json({ error: 'failed' });
  }
});

// Current projected order state
app.get('/orders/state', (req, res) => {
  try {
    const orderId = String(req.query.orderId || '').trim();
    const shop = req.query.shop ? String(req.query.shop) : undefined;
    if (!orderId) return res.status(400).json({ error: 'orderId required' });
    const row = shop ? getOrderState(shop, orderId) : getLatestOrderState(orderId);
    if (!row) return res.status(404).json({ error: 'not found' });
    const payload = {
      shop: row.shop,
      orderId: row.order_id,
      status: row.status,
      lastEventId: row.last_event_id,
      lastEventTs: row.last_event_ts,
      updatedAt: row.updated_at,
      extras: (() => { try { return row.extras_json ? JSON.parse(row.extras_json) : null; } catch { return null; } })(),
    };
    res.json(payload);
  } catch (e) {
    res.status(500).json({ error: 'failed' });
  }
});

app.listen(PORT, () => {
  logger.info(`WA server listening on http://localhost:${PORT}`);
  startBaileys().catch((e) => logger.error(e));
});
