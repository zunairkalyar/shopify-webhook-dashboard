// Alerts service: Slack (required if webhook set) and optional Email via SMTP
// Configure via env:
//  - ALERT_SLACK_WEBHOOK_URL
//  - ALERT_EMAIL_TO, ALERT_EMAIL_FROM, SMTP_URL or SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS
//  - ALERT_SLA_WINDOW_SEC, ALERT_SLA_MAX_BLOCKED, ALERT_SLA_MAX_UNVERIFIED

let nodemailer; // dynamic import on first use

const slackUrl = process.env.ALERT_SLACK_WEBHOOK_URL;
const emailTo = process.env.ALERT_EMAIL_TO;
const emailFrom = process.env.ALERT_EMAIL_FROM || process.env.ALERT_EMAIL_TO;

async function ensureMailer() {
  if (!nodemailer) {
    try {
      nodemailer = await import('nodemailer');
    } catch (e) {
      throw new Error("Missing dependency 'nodemailer'. Install with: npm i nodemailer");
    }
  }
}

export async function sendSlack(text, meta = {}) {
  if (!slackUrl) return;
  try {
    await fetch(slackUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: typeof text === 'string' ? text : JSON.stringify(text), ...meta })
    });
  } catch {}
}

export async function sendEmail(subject, text) {
  if (!emailTo || !emailFrom) return;
  await ensureMailer();
  let transporter;
  try {
    if (process.env.SMTP_URL) {
      transporter = nodemailer.createTransport(process.env.SMTP_URL);
    } else {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
      });
    }
    await transporter.sendMail({ from: emailFrom, to: emailTo, subject, text });
  } catch {}
}

export async function alertInfo(message, details) {
  await sendSlack(`INFO: ${message}`);
  // Email optional for info
}

export async function alertWarn(message, details) {
  await sendSlack(`WARN: ${message}`);
  await sendEmail(`[WARN] ${message}`, JSON.stringify(details || {}, null, 2));
}

export async function alertError(message, details) {
  await sendSlack(`ERROR: ${message}`);
  await sendEmail(`[ERROR] ${message}`, JSON.stringify(details || {}, null, 2));
}

// --- SLA Monitor ---
const windowSec = Number(process.env.ALERT_SLA_WINDOW_SEC || 300); // 5 min default
const maxBlocked = Number(process.env.ALERT_SLA_MAX_BLOCKED || 10);
const maxUnverified = Number(process.env.ALERT_SLA_MAX_UNVERIFIED || 10);
const _events = [];

export function recordEventOutcome({ verified, allowed, topic, shop }) {
  const now = Date.now();
  _events.push({ ts: now, verified, allowed, topic, shop });
  // trim old
  const cutoff = now - windowSec * 1000;
  while (_events.length && _events[0].ts < cutoff) _events.shift();
}

export function startSlaMonitor() {
  setInterval(async () => {
    const now = Date.now();
    const cutoff = now - windowSec * 1000;
    const windowed = _events.filter(e => e.ts >= cutoff);
    const blocked = windowed.filter(e => e.allowed === false).length;
    const unverified = windowed.filter(e => e.verified === false).length;
    if (blocked > maxBlocked) {
      await alertWarn(`SLA breach: ${blocked} blocked events in last ${windowSec}s`, { blocked, windowSec });
    }
    if (unverified > maxUnverified) {
      await alertWarn(`SLA breach: ${unverified} unverified events in last ${windowSec}s`, { unverified, windowSec });
    }
  }, Math.max(30, Math.floor(windowSec / 3)) * 1000);
}

