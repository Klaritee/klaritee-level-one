# Legal Knowledge Base Reference

This application is the standalone Legal Knowledge Base reference API from Klaritee Level One. It imports a CUAD-compatible contract corpus, builds content-addressed TAP runtime artifacts, supports deterministic query and clause matching, and exposes the legal-baseline adapter used by contract applications.

The application includes the complete TAP runtime derived from CUAD v1: 20,910 annotated references across 510 contracts, 41 categories, and 33 legal primitives. A small synthetic fixture is included for isolated tests.

## Requirements

- Node.js 22 or later
- npm

## Install and run

```bash
npm ci
npm run dev
```

`npm run dev` rebuilds the runtime's reference shards, verifies all 632 runtime files, and starts the local API on port `4001`. The hydrated runtime occupies about 2.3 GB. When the shards on disk already match `runtime.sha256`, hydration only re-verifies them.

From the Level One repository root, the equivalent commands are:

```bash
npm run install:all
npm run dev:legal-knowledge-base
```

## Endpoints

The local Node server exposes:

- `GET /health`
- `GET /ready`
- `POST /api/contracts/legal-baseline`

The `api/` directory also contains serverless handlers for:

- `GET /api/health`
- `GET /api/ready`
- `POST /api/contracts/legal-baseline`

Example request:

```bash
curl -X POST http://localhost:4001/api/contracts/legal-baseline \
  -H "content-type: application/json" \
  --data '{
    "runId": "public-example",
    "inputHash": "public-example-input",
    "contractType": "msa",
    "jurisdiction": "NY",
    "clauses": [
      {
        "clauseId": "governing-law",
        "heading": "Governing Law",
        "text": "This Agreement is governed by the laws of the State of New York.",
        "sourceSpan": {
          "start": 0,
          "end": 65,
          "text": "This Agreement is governed by the laws of the State of New York."
        }
      }
    ],
    "findings": []
  }'
```

## Environment

Copy `.env.example` to `.env` when configuration is needed.

| Variable | Purpose |
| --- | --- |
| `PORT` | Local HTTP port. Defaults to `4001`. |
| `NODE_ENV` | Runtime environment name. |
| `LKB_REQUIRE_API_KEY` | Requires `x-lkb-api-key` when set to `true`. Production also requires a key by default. |
| `LKB_API_KEY` | Operator-provided API key. Leave empty for the public local example. |
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT` | Local TAP runtime directory. Defaults to the committed runtime. The directory `R` must have a digest inventory `R.sha256`. |
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_BASE_URL` | Optional URL for remotely hosted runtime artifacts. |
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_BEARER_TOKEN` | Optional token for an operator-controlled runtime store. |
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_SHARD_CACHE_SIZE` | Reference shards retained in memory. Defaults to `2`. |

## Data

| Path | Content |
| --- | --- |
| `data/sources/tap/normalized/runtime/` | Runtime manifest, categories, primitives, contracts, and indexes (590 files, committed). `references/` is created by hydration and not committed. |
| `data/sources/tap/normalized/runtime-normalized/references/` | The 42 reference shards without `normalizedContext` and `rawContext` (committed). |
| `data/sources/tap/normalized/runtime.sha256` | SHA-256 of all 632 runtime files of the source runtime. |
| `data/sources/tap/normalized/LICENSE-DATA.md` | CUAD v1 attribution and license (CC BY 4.0). |
| `data/sources/tap/fixtures/cuad/` | Synthetic CUAD-compatible fixture for isolated tests. |

Each reference record's `normalizedContext` and `rawContext` are exact copies of its contract's `normalizedText` and `rawText`, so the shards are committed without them. `npm run runtime:hydrate` restores the fields, serializes each shard exactly as the runtime builder does, and accepts a shard only if its SHA-256 matches `runtime.sha256`. If any shard differs, hydration stops and leaves no partial runtime in place.

The server serves a runtime only when every file matches its digest inventory. `/ready` reports the runtime's `importId`, `referenceCount`, and verification state. Otherwise it returns `503` with `LKB_RUNTIME_NOT_READY`, and the legal-baseline endpoint returns the same error rather than serving the runtime.

To build a runtime from your own copy of CUAD v1:

1. Obtain it from The Atticus Project's official distribution and follow its license and attribution requirements.
2. Place the extracted files under `data/sources/tap/raw/`.
3. Run `npm run tap:import -- --target=raw` and then `npm run tap:build-runtime -- --target=raw`.

The output is written to `data/sources/tap/build/` with its own digest inventory. The import and build require an explicit target and never write to the committed runtime.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run runtime:hydrate` | Rebuilds the 42 reference shards and verifies each against `runtime.sha256`. |
| `npm run runtime:verify` | Verifies all 632 runtime files and the manifest values. Prints PASS, FAIL, or BLOCKED per check. |
| `npm run fixture:prepare` | Imports the synthetic fixture and builds its runtime in `data/sources/tap/fixtures/runtime`. |
| `npm run typecheck` | Runs the TypeScript compiler without emitting files. |
| `npm run test:smoke` | Runs query, matching, adapter, API, and serverless-handler smoke tests against the full runtime. |
| `npm run test:fixture` | Builds the fixture runtime and runs the same smoke tests against it. Requires a POSIX shell. |
| `npm test` | Hydrates, verifies, and runs both smoke suites. |
| `npm run build` | Type-checks, hydrates, verifies, and runs the smoke suite against the full runtime. |
| `npm start` | Starts the local Node API using the hydrated runtime. |

## Docker

```bash
docker build -t klaritee-legal-knowledge-base .
docker run --rm -p 4001:4001 klaritee-legal-knowledge-base
```

The image build hydrates the runtime and verifies all 632 files; the build fails if any file differs. The image contains the hydrated runtime (about 2.3 GB).

## Serverless deployment

The hydrated runtime exceeds serverless function size limits. Serverless deployment of the full runtime is not supported in this release. See [DEPLOYMENT.md](DEPLOYMENT.md).

See [KNOWN_LIMITATIONS.md](../../KNOWN_LIMITATIONS.md) for release constraints and [ORIGINS.md](../../ORIGINS.md) for source provenance.

## License

The application code is distributed under the repository's Apache License 2.0. The runtime data is derived from CUAD v1 by The Atticus Project and is licensed under CC BY 4.0; see [LICENSE-DATA.md](data/sources/tap/normalized/LICENSE-DATA.md).
