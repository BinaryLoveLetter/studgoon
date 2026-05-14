# StudGoon — Multi-stage Docker build
# Stage 1: Build frontend
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts 2>/dev/null; npm ci 2>/dev/null
COPY . .
RUN npm run build

# Stage 2: Production runtime
FROM node:20-alpine
WORKDIR /app

# Create non-root user
RUN addgroup -g 1001 studgoon && adduser -u 1001 -G studgoon -s /bin/sh -D studgoon

# Copy production dependencies
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

# Copy backend and built frontend
COPY --from=builder /app/dist ./dist
COPY backend/ ./backend/

# Use non-root user
USER studgoon

ENV NODE_ENV=production
ENV BACKEND_PORT=8787

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://localhost:8787/api/health || exit 1

CMD ["node", "backend/server.js"]
