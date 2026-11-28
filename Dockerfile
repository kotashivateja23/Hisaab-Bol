# Multi-stage Dockerfile for Hisaab Bol (Node.js Express + Vite React PWA)
FROM node:22-alpine AS base

WORKDIR /app

COPY package*.json ./


FROM base AS dev

ENV NODE_ENV=development
ENV PORT=3000

RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]


FROM dev AS builder

# Build the production Vite bundle + Service Worker precache manifest into /app/dist
RUN npm run build


FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install production runtime dependencies only
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

# Copy built frontend assets and server entry point
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npm", "start"]
