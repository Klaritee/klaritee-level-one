# Klaritee Level One

Klaritee Level One is an open-source historical release containing four early Klaritee reference systems:

1. **Checkpoint V0** — the earliest local geometric text-analysis prototype.
2. **Verify Reference** — the early document-verification application with selectable document types.
3. **Contracts Reference** — the original 37-detector Contract Lens inside Verify, with contract profiles, findings, maps, negotiation planning, and receipt output.
4. **Legal Knowledge Base Reference** — the standalone TAP/CUAD legal-reference engine, runtime builder, query and matching APIs, and contract legal-baseline adapter.

These are intentionally early, uncalibrated systems. They are not the current Klaritee architecture, product tier, detector inventory, or calibration stack.

## Run locally

Requirements: Node.js 22+ and npm.

```bash
npm run install:all
npm run dev:checkpoint
```

Checkpoint V0 opens at [http://localhost:3000](http://localhost:3000).

In a separate terminal:

```bash
npm run dev:verify
```

Verify opens at [http://localhost:3001](http://localhost:3001). Select **Contracts** in the lens switcher to open the Contract Lens, or go directly to [http://localhost:3001/verify/lens/contract](http://localhost:3001/verify/lens/contract).

In another terminal:

```bash
npm run dev:legal-knowledge-base
```

The Legal Knowledge Base API opens at [http://localhost:4001](http://localhost:4001). It serves the complete CUAD-derived TAP runtime. The first run rebuilds the runtime's reference shards from their committed normalized form and verifies all 632 runtime files; allow about 2.3 GB of free disk space.

No account, database, hosted service, or LLM is required for the included analysis paths. The Legal Knowledge Base supports optional API-key protection for deployments.

## Repeatability

The Level One analysis paths are content-addressed and stateless. Identical normalized input and identical options produce identical serialized Verify and Contracts outputs, including stable run identifiers and receipt hashes. Runtime clock and timing values are deliberately fixed in this historical reference release so operational metadata cannot alter the bytes.

Run the repeatability checks:

```bash
npm test
```

Changing the input changes the content hash and may change the findings. Restoring the exact input restores the exact output for the same engine version and options.

## Structure

| Path | Purpose |
| --- | --- |
| `apps/checkpoint-v0` | Earliest local prototype |
| `apps/verify` | Verify Reference and 37-detector Contracts Reference |
| `apps/legal-knowledge-base` | Legal-reference API, TAP runtime builder, query, and matching engine |
| `KNOWN_LIMITATIONS.md` | Known constraints and starting points |
| `ORIGINS.md` | Exact source snapshots and release changes |

## Build

```bash
npm run build
```

The applications are built independently. For deployment, configure the project root as `apps/checkpoint-v0`, `apps/verify`, or `apps/legal-knowledge-base`.

## License

Apache License 2.0. You may use, modify, and redistribute this code under the license terms. Klaritee names and marks are not granted for use as branding or endorsement.

The Legal Knowledge Base runtime data is derived from CUAD v1 by The Atticus Project and is licensed under CC BY 4.0. See [NOTICE](NOTICE).
