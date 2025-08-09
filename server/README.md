Backend WhatsApp bridge (Baileys) + Shopify Webhooks

WhatsApp Endpoints:
- GET /status -> { status: 'open'|'close'|'connecting'|..., user }
- GET /qr -> { connected: boolean, qr?: dataURL }
- POST /send -> { jid? string, phone? string, text: string }

Shopify Webhook Endpoints:
- POST /webhooks/shopify (generic)
- POST /webhooks/shopify/:topic (topic-specific, e.g. /webhooks/shopify/orders/create)
  - Verify HMAC if SHOPIFY_WEBHOOK_SECRET is set
- GET /webhooks/shopify/ping -> { ok: true }
- GET /webhooks/shopify/config -> { secretSet, allowedTopics }
- GET /webhooks/shopify/events?limit=50 -> recent events
- POST /webhooks/shopify/clear -> { ok: true } (clears in-memory events)

Env:
- SHOPIFY_WEBHOOK_SECRET=YOUR_SHOPIFY_SHARED_SECRET
- SHOPIFY_ALLOWED_TOPICS=orders/create,orders/updated (optional allowlist)

Start: npm run wa:server
