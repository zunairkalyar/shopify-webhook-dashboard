# Backend Dockerfile for WhatsApp + Shopify server
# Uses node:22-bullseye for good better-sqlite3 support

FROM node:22-bullseye

# Create app directory
WORKDIR /app

# Only copy files needed for backend
COPY package.json package-lock.json ./
COPY server ./server

# Install only production dependencies
RUN npm ci --omit=dev

# Expose the server port
EXPOSE 4000

# Runtime environment defaults (override in platform settings)
ENV NODE_ENV=production \
    WA_SERVER_PORT=4000 \
    JSON_LIMIT=1mb \
    RAW_LIMIT=1mb \
    ALERT_SLA_WINDOW_SEC=300 \
    ALERT_SLA_MAX_BLOCKED=10 \
    ALERT_SLA_MAX_UNVERIFIED=10 \
    SQLITE_PATH=/data/data.sqlite

# Create data dir for SQLite and bind mount or persistent volume
RUN mkdir -p /data && chown -R node:node /data
VOLUME ["/data"]

# Use non-root user for safety
USER node

# Start the backend
CMD ["node", "server/index.js"]

