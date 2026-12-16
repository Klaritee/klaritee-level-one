# Klaritee Level One

Klaritee Level One is an open-source release of Klaritee Focus, Klaritee's contracts product, together with four early Klaritee reference systems.

## Klaritee Focus

Klaritee Focus is the contract workspace built on the Crane & Shoree engine. It recognizes legal terms in a contract, explains what each one means and why it matters, anchors every occurrence to exact character offsets, and issues SHA-256 hash receipts and reports. It includes the Chrome extension, the Word add-in, and an API with keys.

Recognition is exact and binary against a validated, frozen registry of 1,967 terms (2,547 aliases across 21 categories). The registry is versioned and hash-sealed, and any change to what Focus recognizes is an explicit registry update. There are no probabilistic confidence thresholds or tuning curves. The same contract and engine version always produce byte-identical output. Focus ships with its determinism, registry-hash, category, benchmark-regression, extension, and Word add-in test suites (269 tests).

## Early reference systems

1. **Checkpoint V0** — the earliest local geometric text-analysis prototype.
2. **Verify Reference** — the early document-verification application with selectable document types.
3. **Contracts Reference** — the 43-detector Contract Lens inside Verify, with contract profiles, findings, maps, negotiation planning, and receipt output.
4. **Legal Knowledge Base Reference** — the standalone TAP/CUAD legal-reference engine, runtime builder, query and matching APIs, and contract legal-baseline adapter.

These four are intentionally early, uncalibrated systems. They are not the current Klaritee architecture, product tier, detector inventory, or calibration stack.

## Run locally

Requirements: Node.js 22+ and npm. Klaritee Focus requires Node.js 24+.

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

In another terminal:

```bash
npm run dev:focus
```

Klaritee Focus opens at [http://localhost:3002](http://localhost:3002). Paste or upload a contract and run it. API keys, the Chrome extension, and the Word add-in work from the same address. Sign-in with Clerk and a Neon database are optional; see [apps/focus/SETUP.md](apps/focus/SETUP.md).

No account, database, hosted service, or LLM is required for the included analysis paths. The Legal Knowledge Base supports optional API-key protection for deployments.

## Repeatability

The reference systems' analysis paths are content-addressed and stateless. Identical normalized input and identical options produce identical serialized Verify and Contracts outputs, including stable run identifiers and receipt hashes. Runtime clock and timing values are deliberately fixed in these historical reference systems so operational metadata cannot alter the bytes.

Run the repeatability checks:

```bash
npm test
```

Klaritee Focus returns byte-identical output for the same contract and engine version, with `inputHash`, `registryHash`, `occurrencesHash`, and `deterministicOutputHash` receipts. Its tests run as part of `npm test`.

Changing the input changes the content hash and may change the findings. Restoring the exact input restores the exact output for the same engine version and options.

## Structure

| Path | Purpose |
| --- | --- |
| `apps/checkpoint-v0` | Earliest local prototype |
| `apps/verify` | Verify Reference and 43-detector Contracts Reference |
| `apps/legal-knowledge-base` | Legal-reference API, TAP runtime builder, query, and matching engine |
| `apps/focus` | Klaritee Focus: Crane & Shoree engine, contract workspace, reports, API, Chrome extension, Word add-in (AGPL-3.0) |
| `KNOWN_LIMITATIONS.md` | Known constraints and starting points |
| `ORIGINS.md` | Exact source snapshots and release changes |

## Build

```bash
npm run build
```

The applications are built independently. For deployment, configure the project root as `apps/checkpoint-v0`, `apps/verify`, `apps/legal-knowledge-base`, or `apps/focus`.

## License

Apache License 2.0, except `apps/focus`. You may use, modify, and redistribute this code under the license terms. Klaritee names and marks are not granted for use as branding or endorsement.

Klaritee Focus (`apps/focus`) is licensed under the GNU Affero General Public License v3.0. See [apps/focus/LICENSE](apps/focus/LICENSE). If you run a modified version of Focus as a network service, the AGPL requires you to offer its users the corresponding source.

The Legal Knowledge Base runtime data is derived from CUAD v1 by The Atticus Project and is licensed under CC BY 4.0. See [NOTICE](NOTICE).
