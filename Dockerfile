# Stage 1: Build the Hexavora web app & PWA bundle
FROM node:20-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# Leave VITE_API_BASE_URL empty so the web/PWA deployment calls same-origin /api/* routes
ENV VITE_API_BASE_URL=""
RUN npm run build

# Stage 2: Minimal production runtime (only 4 server dependencies + ffmpeg)
FROM node:20-slim AS runner

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PORT=3000

COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY server.ts ./server.ts
COPY src/mc ./src/mc

EXPOSE 3000

CMD ["npm", "start"]
