# Source snapshots

This repository was assembled from exact historical Klaritee source snapshots on December 10–11, 2026.

| Level One application | Source | Source commit |
| --- | --- | --- |
| Checkpoint V0 | `Klaritee/Klaritee-UI` | `1e58bfff7a50646874369bd544164651cf9c2474` |
| Verify Reference and Contracts Reference | `Klaritee/klaritee-verify` | `1ca90624d67c6bd5fa0f8267aa2807735bcc11d6` |
| Legal Knowledge Base Reference | `Klaritee/legal-Knowledge-base` | `f1fdc3200531d2cb7373347142bba3662feb06c1` |

Release-specific changes are intentionally narrow:

- placed the applications in one repository;
- removed account, database, and API-key requirements from the public analysis routes;
- disabled external LLM execution in the public Contract endpoint;
- included all 43 Contract detectors from the source snapshot, with the engine, Contract Lens and model test suites, golden fixtures and test vectors;
- made run identifiers and operational metadata deterministic;
- added repeatability checks, CI, licensing, and public-run instructions;
- excluded unrelated current-product code, secret-bearing files, backups, and private infrastructure.
- migrated the Legal Knowledge Base as files without importing its private Git history;
- included the complete generated TAP runtime (632 files, 2,276,705,627 bytes, import `TAP_IMPORT_db3d6f9a2904f090076776109b7820ebce6cd687e70814d15760a3e9be22a1cf`) in normalized form: the 590 non-shard files byte for byte, and the 42 reference shards without their `normalizedContext` and `rawContext` fields, which duplicate the contract text already stored in `contracts/` (99,029,987 bytes committed);
- added `runtime.sha256`, the SHA-256 of all 632 source runtime files; `npm run runtime:hydrate` rebuilds the 42 shards and accepts each only if it matches, and `npm run runtime:verify` checks all 632 files and the manifest values;
- moved fixture and raw-corpus builds to their own directories, required an explicit build target, and removed the automatic raw-corpus to fixture fallback;
- removed private deployment addresses;
- stopped the legal-baseline endpoint from accepting `runtimeRoot` in the request body, which let any caller choose the server directory the runtime was read from; such requests now return `400 INVALID_BODY`;
- omitted five files without behavior: the empty root `.gitkeep` and `noop`, the two empty `internalBaselines` placeholders, and the `atticus-governing-law-smoke` workflow, whose smoke test runs in the Level One CI job.

The underlying detector and scoring implementations otherwise retain their historical behavior.
