# Legal Knowledge Base deployment

Run the Legal Knowledge Base as a standalone Node service or a container. Both serve the complete CUAD-derived TAP runtime.

## Disk requirement

The runtime is committed in normalized form (about 99 MB). Hydration rebuilds its 42 reference shards in `data/sources/tap/normalized/runtime/references/`. The hydrated runtime occupies about 2.3 GB.

## Build

```bash
npm ci
npm run build
```

The build type-checks the source, hydrates the runtime, verifies all 632 runtime files against `data/sources/tap/normalized/runtime.sha256` together with the manifest values, and runs the smoke suite against the full runtime. Any digest mismatch stops the build.

## Environment

For a protected production service:

```bash
NODE_ENV=production
LKB_REQUIRE_API_KEY=true
LKB_API_KEY=<operator-generated-secret>
```

Callers send the configured value in the `x-lkb-api-key` header.

`LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT` selects another local runtime directory. A runtime directory `R` is served only when its digest inventory `R.sha256` exists and every file in `R` matches it. When the variable is unset, the committed runtime is used.

`LEGAL_KNOWLEDGE_BASE_RUNTIME_BASE_URL` makes the engine read runtime files over HTTP. A remote runtime cannot be verified file by file, so `/ready` reports its verification state as `BLOCKED` with reason `REMOTE_RUNTIME_NOT_VERIFIABLE` and the legal-baseline endpoint does not serve it.

## Local Node service

```bash
npm run runtime:hydrate
npm run runtime:verify
npm start
```

The Node service exposes `/health`, `/ready`, and `/api/contracts/legal-baseline`.

`/health` reports process availability. `/ready` returns `200` with the runtime's `importId`, `referenceCount`, and verification state `PASS` when the runtime matches its digest inventory. Otherwise it returns `503` with `LKB_RUNTIME_NOT_READY`, the verification state (`FAIL` or `BLOCKED`), and a reason code.

## Container

```bash
docker build -t klaritee-legal-knowledge-base .
docker run --rm -p 4001:4001 \
  -e NODE_ENV=production \
  -e LKB_REQUIRE_API_KEY=true \
  -e LKB_API_KEY=<operator-generated-secret> \
  klaritee-legal-knowledge-base
```

The image build hydrates the runtime and verifies all 632 files; the build fails if any file differs. The final image contains the hydrated runtime and its digest inventory.

## Serverless deployment

The `api/` directory contains handlers for `/api/health`, `/api/ready`, and `/api/contracts/legal-baseline` with the deployment project root set to `apps/legal-knowledge-base`. The hydrated runtime (about 2.3 GB) exceeds serverless function size limits, so serverless deployment of the full runtime is not supported in this release.

Keep credentials in the deployment provider's secret store. The committed `.env.example` contains variable names and public-safe defaults.
