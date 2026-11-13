# syntax=docker/dockerfile:1
# Build from repository root. Targets: web, cms, api, migrations.
FROM node:24-bookworm-slim AS dependencies
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
WORKDIR /workspace
RUN npm install --global pnpm@11.22.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json ./apps/api/package.json
COPY apps/cms/package.json ./apps/cms/package.json
COPY apps/web/package.json ./apps/web/package.json
COPY packages/api-client/package.json ./packages/api-client/package.json
COPY packages/config/package.json ./packages/config/package.json
COPY packages/types/package.json ./packages/types/package.json
COPY packages/ui-tokens/package.json ./packages/ui-tokens/package.json
RUN --mount=type=cache,id=newsodaya-pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --filter '!@newsodaya/mobile' --store-dir=/pnpm/store
COPY . .
RUN pnpm --filter @newsodaya/types build && pnpm --filter @newsodaya/ui-tokens build

FROM dependencies AS web-build
# Public values only. Never pass private credentials as Docker build args.
ARG NEXT_PUBLIC_SITE_URL
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_MEDIA_HOST
ARG MEDIA_ORIGIN
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_MEDIA_HOST=$NEXT_PUBLIC_MEDIA_HOST \
    MEDIA_ORIGIN=$MEDIA_ORIGIN \
    API_INTERNAL_URL=http://127.0.0.1:9/v1 \
    NEXT_TELEMETRY_DISABLED=1
RUN test -n "$NEXT_PUBLIC_SITE_URL" && test -n "$NEXT_PUBLIC_API_URL" && test -n "$MEDIA_ORIGIN"
RUN pnpm --filter @newsodaya/web build

FROM node:24-bookworm-slim AS web
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=web-build --chown=node:node /workspace/apps/web/.next/standalone ./
COPY --from=web-build --chown=node:node /workspace/apps/web/.next/static ./apps/web/.next/static
COPY --from=web-build --chown=node:node /workspace/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]

FROM dependencies AS cms-build
ENV NEXT_TELEMETRY_DISABLED=1
# A build-only placeholder; production must inject its own PAYLOAD_SECRET.
RUN PAYLOAD_SECRET=build-only-placeholder-not-a-runtime-secret pnpm --filter @newsodaya/cms build

FROM node:24-bookworm-slim AS cms
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3001 PAYLOAD_PUSH=false
COPY --from=cms-build --chown=node:node /workspace/apps/cms/.next/standalone ./
COPY --from=cms-build --chown=node:node /workspace/apps/cms/.next/static ./apps/cms/.next/static
USER node
EXPOSE 3001
CMD ["node", "apps/cms/server.js"]

FROM dependencies AS api-build
RUN pnpm --filter @newsodaya/api build
RUN pnpm --filter @newsodaya/api deploy --legacy --prod /api-runtime

FROM node:24-bookworm-slim AS api
WORKDIR /app
ENV NODE_ENV=production PORT=8080
COPY --from=api-build --chown=node:node /api-runtime ./
COPY --from=api-build --chown=node:node /workspace/apps/api/dist ./dist
USER node
EXPOSE 8080
CMD ["node", "dist/main.js"]

# One-off jobs only. Includes migration tooling; never use as a public app.
FROM dependencies AS migrations
ENV NODE_ENV=production PAYLOAD_PUSH=false
USER node
CMD ["node", "infra/azure/migrate.mjs"]
