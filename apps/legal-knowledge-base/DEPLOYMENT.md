# Legal Knowledge Base deployment

Run the Legal Knowledge Base as a standalone Node service, a container, or serverless handlers rooted at this application directory.

## Build

```bash
npm ci
npm run build
```

The build validates the TypeScript source, generates a runtime from the included synthetic fixture, and runs the complete smoke suite.

## Environment

For a protected production service:

```bash
NODE_ENV=production
LKB_REQUIRE_API_KEY=true
LKB_API_KEY=<operator-generated-secret>
LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT=data/sources/tap/normalized/runtime
```

Callers send the configured value in the `x-lkb-api-key` header.

For an operator-hosted runtime store, configure:

```bash
LEGAL_KNOWLEDGE_BASE_RUNTIME_BASE_URL=https://example.invalid/legal-runtime
LEGAL_KNOWLEDGE_BASE_RUNTIME_BEARER_TOKEN=<optional-store-token>
```

The base URL must expose `tapRuntimeManifest.json`, `indexes/*.json`, and `references/*.json` with the generated runtime layout.

## Local Node service

```bash
npm run sample:prepare
npm start
```

The Node service exposes `/health`, `/ready`, and `/api/contracts/legal-baseline`.

## Serverless deployment

Set the deployment project root to `apps/legal-knowledge-base`. The handlers expose `/api/health`, `/api/ready`, and `/api/contracts/legal-baseline`.

The health endpoint reports process availability. The readiness endpoint returns `200` when the runtime manifest is readable and `503` with `LKB_RUNTIME_NOT_READY` when it is unavailable.

## Container

```bash
docker build -t klaritee-legal-knowledge-base .
docker run --rm -p 4001:4001 \
  -e NODE_ENV=production \
  -e LKB_REQUIRE_API_KEY=true \
  -e LKB_API_KEY=<operator-generated-secret> \
  klaritee-legal-knowledge-base
```

The supplied image contains the synthetic sample runtime. Deployments using another corpus can mount generated runtime artifacts at `/app/data/sources/tap/normalized/runtime` or configure the remote runtime variables.

Keep credentials in the deployment provider's secret store. The committed `.env.example` contains variable names and public-safe defaults.
