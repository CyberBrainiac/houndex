# The image of the back app (openspec change 261208-1526).
# Build from the repository root: docker build -f apps/back/Dockerfile -t template-back .
# `pnpm security:check` checks this file (SEC-05.11, SEC-06.13, SEC-06.15).

# Node.js of .nvmrc, fixed by its digest (DI5). Dependabot updates the digest (DI12).
FROM node:26.15.1-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS base
WORKDIR /app
# The pnpm version of packageManager. Node.js 26 has no Corepack (DI6).
RUN npm install -g pnpm@12.29.0

# Only the packages of the back app (DI2).
FROM base AS prune
COPY . .
RUN pnpm dlx turbo@2.11.13 prune back --docker

# Install with the lockfile and build (DI3).
FROM base AS build
COPY --from=prune /app/out/json/ ./
# The install scripts run below: `prisma generate` needs the schema of the full sources (openspec change 261217-1318, DB11).
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY --from=prune /app/out/full/ ./
# turbo prune copies no shared root config.
COPY tsconfig.base.json ./
# The schema engine of `prisma migrate` and the Prisma client that `nest build` compiles (DB3).
RUN pnpm rebuild @prisma/engines && pnpm --filter back db:generate
RUN pnpm turbo run build --filter=back

# Applies the migrations before a deploy starts the back app and the worker (openspec change 261217-1318, DB11).
# Build it with `--target migrate`. It needs DATABASE_URL.
FROM build AS migrate
# GitHub connects the package with the repository (openspec change 261226-1421, PI6).
LABEL org.opencontainers.image.source=https://github.com/CyberBrainiac/houndex
USER node
CMD ["pnpm", "--filter", "back", "db:deploy"]

# The production dependencies only. No install scripts: the production install has no Prisma CLI (DB11).
FROM base AS deps
COPY --from=prune /app/out/json/ ./
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

FROM node:26.15.1-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e AS run
# GitHub connects the package with the repository (openspec change 261226-1421, PI6).
LABEL org.opencontainers.image.source=https://github.com/CyberBrainiac/houndex
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/ ./
COPY --from=build /app/packages/shared/dist/ ./packages/shared/dist/
COPY --from=build /app/apps/back/dist/ ./apps/back/dist/
# No root rights in the container (DI7, SEC-05.11).
USER node
EXPOSE 3000
# The slim image has no curl (DI9).
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Node.js is process 1 and gets SIGTERM from docker stop (DI8, SEC-03.15).
CMD ["node", "--disable-proto=delete", "apps/back/dist/main.js"]
