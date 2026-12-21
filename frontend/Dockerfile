# syntax=docker/dockerfile:1
# package-lock.json 기준(npm ci). package.json의 packageManager 필드(pnpm) 및 pnpm-lock.yaml과 불일치하므로 정리는 팀 결정 필요

FROM node:22-alpine AS deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js의 rewrites()는 next build 시점에 평가되어 목적지 URL이 빌드 산출물(routes-manifest)에 고정됩니다.
# 따라서 docker compose 런타임 환경변수만으로는 rewrites 목적지가 변경되지 않을 수 있으므로,
# builder 단계에 ARG/ENV로 내부 Docker 네트워크 서비스 주소를 주입해 빌드합니다.
ARG BACKEND_URL=http://backend:8080
ARG MARKET_DATA_URL=http://market-data:8000
ENV BACKEND_URL=${BACKEND_URL}
ENV MARKET_DATA_URL=${MARKET_DATA_URL}
ENV NEXT_TELEMETRY_DISABLED=1

RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
