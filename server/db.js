// Simple SQLite DAO for connected Shopify shops
// Uses better-sqlite3 (sync API) via dynamic import so server can start only after DB is ready.

let Database;
let db;

export async function initDb(dbPath) {
  if (!Database) {
    try {
      const mod = await import('better-sqlite3');
      Database = mod.default;
    } catch (e) {
      throw new Error("Missing dependency 'better-sqlite3'. Install with: npm i better-sqlite3");
    }
  }
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  migrate();
}

function migrate() {
  const createShops = `
    CREATE TABLE IF NOT EXISTS shops (
      shop TEXT PRIMARY KEY,
      access_token TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `;
  const createCampaigns = `
    CREATE TABLE IF NOT EXISTS campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      message TEXT NOT NULL,
      recipients_json TEXT NOT NULL,
      rate_per_minute INTEGER NOT NULL,
      status TEXT NOT NULL,
      total INTEGER NOT NULL,
      sent INTEGER NOT NULL,
      failed INTEGER NOT NULL,
      current_index INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      started_at TEXT,
      updated_at TEXT NOT NULL,
      last_error TEXT
    );
  `;
  const createOrderEvents = `
    CREATE TABLE IF NOT EXISTS orders_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop TEXT NOT NULL,
      topic TEXT,
      order_id TEXT,
      event_ts TEXT NOT NULL,
      verified INTEGER NOT NULL,
      allowed INTEGER NOT NULL,
      hash TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `;
  const idxOrderEventsUnique = `
    CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_events_shop_hash ON orders_events (shop, hash);
  `;
  const createOrderState = `
    CREATE TABLE IF NOT EXISTS orders_state (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      shop TEXT NOT NULL,
      order_id TEXT NOT NULL,
      status TEXT,
      last_event_id INTEGER,
      last_event_ts TEXT,
      updated_at TEXT NOT NULL,
      extras_json TEXT,
      UNIQUE(shop, order_id)
    );
  `;
  db.exec(createShops);
  db.exec(createCampaigns);
  db.exec(createOrderEvents);
  db.exec(idxOrderEventsUnique);
  db.exec(createOrderState);
}

export function upsertShop(shop, accessToken) {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO shops (shop, access_token, created_at, updated_at)
    VALUES (@shop, @access_token, @created_at, @updated_at)
    ON CONFLICT(shop) DO UPDATE SET access_token=excluded.access_token, updated_at=excluded.updated_at;
  `);
  stmt.run({ shop, access_token: accessToken, created_at: now, updated_at: now });
}

export function deleteShop(shop) {
  const stmt = db.prepare('DELETE FROM shops WHERE shop = ?');
  stmt.run(shop);
}

export function listShops() {
  const rows = db.prepare('SELECT shop, created_at AS connectedAt FROM shops ORDER BY updated_at DESC').all();
  return rows;
}

export function getShop(shop) {
  const row = db.prepare('SELECT shop, access_token AS accessToken, created_at, updated_at FROM shops WHERE shop = ?').get(shop);
  return row || null;
}

// --- Campaigns DAO ---
export function createCampaign({ name, message, recipients, ratePerMinute }) {
  const now = new Date().toISOString();
  const recipientsJson = JSON.stringify(recipients);
  const stmt = db.prepare(`
    INSERT INTO campaigns (name, message, recipients_json, rate_per_minute, status, total, sent, failed, current_index, created_at, updated_at)
    VALUES (@name, @message, @recipients_json, @rate_per_minute, 'created', @total, 0, 0, 0, @created_at, @updated_at)
  `);
  const info = stmt.run({ name, message, recipients_json: recipientsJson, rate_per_minute: ratePerMinute, total: recipients.length, created_at: now, updated_at: now });
  return info.lastInsertRowid;
}

export function listCampaigns() {
  return db.prepare('SELECT id, name, status, total, sent, failed, rate_per_minute AS ratePerMinute, created_at AS createdAt, started_at AS startedAt, updated_at AS updatedAt, last_error AS lastError FROM campaigns ORDER BY id DESC').all();
}

export function getCampaign(id) {
  const row = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id);
  if (!row) return null;
  return row;
}

export function updateCampaignFields(id, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return;
  const now = new Date().toISOString();
  const assignments = keys.map(k => `${k} = @${k}`).join(', ');
  const stmt = db.prepare(`UPDATE campaigns SET ${assignments}, updated_at = @updated_at WHERE id = @id`);
  stmt.run({ ...fields, updated_at: now, id });
}

// --- Order events + projection ---
export function insertOrderEvent({ shop, topic, orderId, eventTs, verified, allowed, hash, payload }) {
  const now = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO orders_events (shop, topic, order_id, event_ts, verified, allowed, hash, payload_json, created_at)
    VALUES (@shop, @topic, @order_id, @event_ts, @verified, @allowed, @hash, @payload_json, @created_at)
  `);
  try {
    const info = stmt.run({ shop, topic, order_id: orderId || null, event_ts: eventTs, verified: verified ? 1 : 0, allowed: allowed ? 1 : 0, hash, payload_json: JSON.stringify(payload || {}), created_at: now });
    return Number(info.lastInsertRowid);
  } catch (e) {
    // likely unique violation (duplicate)
    return null;
  }
}

export function listOrderEvents({ orderId, shop, limit, offset }) {
  const lim = Math.max(1, Math.min(Number(limit) || 50, 200));
  const off = Math.max(0, Number(offset) || 0);
  if (shop) {
    return db.prepare('SELECT id, shop, topic, order_id AS orderId, event_ts AS eventTs, verified, allowed, hash, payload_json AS payloadJson, created_at AS createdAt FROM orders_events WHERE order_id = ? AND shop = ? ORDER BY id DESC LIMIT ? OFFSET ?').all(orderId, shop, lim, off);
  }
  return db.prepare('SELECT id, shop, topic, order_id AS orderId, event_ts AS eventTs, verified, allowed, hash, payload_json AS payloadJson, created_at AS createdAt FROM orders_events WHERE order_id = ? ORDER BY id DESC LIMIT ? OFFSET ?').all(orderId, lim, off);
}

export function getOrderState(shop, orderId) {
  return db.prepare('SELECT * FROM orders_state WHERE shop = ? AND order_id = ?').get(shop, orderId) || null;
}

export function getLatestOrderState(orderId) {
  return db.prepare('SELECT * FROM orders_state WHERE order_id = ? ORDER BY last_event_ts DESC, updated_at DESC LIMIT 1').get(orderId) || null;
}

export function upsertOrderState({ shop, orderId, status, lastEventId, lastEventTs, extras }) {
  const now = new Date().toISOString();
  const existing = getOrderState(shop, orderId);
  if (!existing) {
    const stmt = db.prepare(`
      INSERT INTO orders_state (shop, order_id, status, last_event_id, last_event_ts, updated_at, extras_json)
      VALUES (@shop, @order_id, @status, @last_event_id, @last_event_ts, @updated_at, @extras_json)
    `);
    stmt.run({ shop, order_id: orderId, status, last_event_id: lastEventId, last_event_ts: lastEventTs, updated_at: now, extras_json: extras ? JSON.stringify(extras) : null });
  } else {
    const stmt = db.prepare(`
      UPDATE orders_state SET status=@status, last_event_id=@last_event_id, last_event_ts=@last_event_ts, updated_at=@updated_at, extras_json=@extras_json
      WHERE shop=@shop AND order_id=@order_id
    `);
    stmt.run({ shop, order_id: orderId, status, last_event_id: lastEventId, last_event_ts: lastEventTs, updated_at: now, extras_json: extras ? JSON.stringify(extras) : existing.extras_json });
  }
}

