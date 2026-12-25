# Builds on linux/amd64 and linux/arm64. Targets: `runner` (the app, default) and `migrate` (migrations and seed).
# The digest pins the multi-platform index, so every machine starts from the same base.
ARG NODE_IMAGE=node:22.24.0-alpine3.25@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400

FROM ${NODE_IMAGE} AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma/schema.prisma prisma/
RUN --mount=type=cache,id=npm,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS builder
COPY . .
# No DATABASE_URL here: the client connects on first use, so the image holds no credentials.
RUN --mount=type=cache,id=next,target=/app/.next/cache BUILD_STANDALONE=true npm run build

FROM base AS migrate
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/src/generated ./src/generated
COPY package.json tsconfig.json prisma.config.ts ./
COPY prisma ./prisma
COPY scripts ./scripts
COPY fixtures ./fixtures
COPY src/lib ./src/lib
USER node
CMD ["npm", "run", "db:deploy"]

FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=6 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/api/health`).then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
ENTRYPOINT ["sh", "/usr/local/bin/entrypoint.sh"]
CMD ["node", "server.js"]
