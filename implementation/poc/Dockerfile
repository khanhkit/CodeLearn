# Single-container local POC. PostgreSQL is embedded; arbitrary learner code is never executed.
FROM node:24.23.0-trixie-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm test && npm run build && npm prune --omit=dev --no-audit --no-fund

# Experimental minimal runtime. Keep the regular runtime as the default until this target passes native ARM64 integration and security checks.
RUN install -d -m 0700 -o 65532 -g 65532 /distroless-data

FROM gcr.io/distroless/nodejs24-debian13:nonroot AS runtime-distroless
ENV NODE_ENV=production \
    CLAB_MODE=docker-poc \
    CLAB_DATA_DIR=/data \
    CLAB_PG_PORT=55439 \
    HOST=0.0.0.0 \
    PORT=8788 \
    APP_ORIGIN=http://127.0.0.1:8788
WORKDIR /app
COPY --from=build --chown=65532:65532 /app/package.json ./package.json
COPY --from=build --chown=65532:65532 /app/node_modules ./node_modules
COPY --from=build --chown=65532:65532 /app/build ./build
COPY --from=build --chown=65532:65532 /app/dist ./dist
COPY --from=build --chown=65532:65532 /app/db ./db
COPY --from=build --chown=65532:65532 --chmod=0700 /distroless-data /data
USER 65532:65532
EXPOSE 8788
HEALTHCHECK --interval=20s --timeout=3s --start-period=45s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:8788/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
CMD ["build/tools/local.js"]

FROM node:24.23.0-trixie-slim AS runtime
ENV NODE_ENV=production \
    CLAB_MODE=docker-poc \
    CLAB_DATA_DIR=/data \
    CLAB_PG_PORT=55439 \
    HOST=0.0.0.0 \
    PORT=8788 \
    APP_ORIGIN=http://127.0.0.1:8788
WORKDIR /app
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/* \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /opt/yarn-v1.22.22 \
    && rm -f /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/yarn /usr/local/bin/yarnpkg /usr/local/bin/corepack
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/build ./build
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/db ./db
RUN install -d -m 0700 -o node -g node /data
USER node
EXPOSE 8788
HEALTHCHECK --interval=20s --timeout=3s --start-period=45s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8788/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "build/tools/local.js"]