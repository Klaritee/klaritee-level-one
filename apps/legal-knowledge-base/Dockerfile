FROM node:22-slim AS runtime-build

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY src ./src
COPY scripts ./scripts
COPY data/sources/tap/normalized ./data/sources/tap/normalized

# Rebuild the 42 reference shards and verify all 632 runtime files against runtime.sha256.
# The build fails if any file differs. The normalized shards are not needed after hydration.
RUN npm run runtime:hydrate \
  && npm run runtime:verify \
  && rm -rf data/sources/tap/normalized/runtime-normalized

FROM node:22-slim

WORKDIR /app

COPY --from=runtime-build /app/package*.json ./
COPY --from=runtime-build /app/node_modules ./node_modules
COPY --from=runtime-build /app/src ./src
COPY --from=runtime-build /app/data/sources/tap/normalized ./data/sources/tap/normalized

ENV PORT=4001
EXPOSE 4001

CMD ["npm", "run", "lkb:server:prod"]
