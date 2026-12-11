# Legal Knowledge Base Reference

This application is the standalone Legal Knowledge Base reference API from Klaritee Level One. It imports a CUAD-compatible contract corpus, builds content-addressed TAP runtime artifacts, supports deterministic query and clause matching, and exposes the legal-baseline adapter used by contract applications.

The repository includes a small synthetic fixture. The fixture lets external developers build the runtime, execute every smoke test, and start the API without downloading a separate corpus.

## Requirements

- Node.js 22 or later
- npm

## Install and run

```bash
npm ci
npm run dev
```

`npm run dev` builds the sample runtime from the included fixture and starts the local API on port `4001`.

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
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT` | Local TAP runtime directory. |
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_BASE_URL` | Optional URL for remotely hosted runtime artifacts. |
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_BEARER_TOKEN` | Optional token for an operator-controlled runtime store. |
| `LEGAL_KNOWLEDGE_BASE_RUNTIME_SHARD_CACHE_SIZE` | Reference shards retained in memory. Defaults to `2`. |

## Data

The committed fixture under `data/sources/tap/fixtures/cuad/` is synthetic and intended for tests and demonstrations.

To use the full CUAD v1 corpus:

1. Obtain it from The Atticus Project's official distribution.
2. Review and follow its license and attribution requirements.
3. Place the extracted files under `data/sources/tap/raw/`.
4. Run `npm run sample:prepare`.

The import pipeline prefers complete files under `data/sources/tap/raw/` and falls back to the committed fixture. Generated normalized files and runtime shards are excluded from Git.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run sample:prepare` | Imports the available corpus and builds runtime artifacts. |
| `npm run typecheck` | Runs the TypeScript compiler without emitting files. |
| `npm test` | Runs query, matching, adapter, API, and serverless smoke tests. |
| `npm run build` | Type-checks, builds the sample runtime, and runs the smoke suite. |
| `npm start` | Starts the local Node API using the current runtime. |

## Docker

```bash
docker build -t klaritee-legal-knowledge-base .
docker run --rm -p 4001:4001 klaritee-legal-knowledge-base
```

The image builds the included sample runtime during image creation.

## Public-reference scope

The generated full-corpus runtime from the private source repository is excluded from this release. It was approximately 2.28 GB and contained derived reference material. The public application includes the engine, importers, builders, API routes, tests, and synthetic sample needed to reproduce the complete execution path.

See [KNOWN_LIMITATIONS.md](../../KNOWN_LIMITATIONS.md) for release constraints and [ORIGINS.md](../../ORIGINS.md) for source provenance.

## License

The application code is distributed under the repository's Apache License 2.0. External datasets retain their own terms.
