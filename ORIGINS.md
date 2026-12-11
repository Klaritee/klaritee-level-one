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
- restored the original 37 active Contract detectors;
- made run identifiers and operational metadata deterministic;
- added repeatability checks, CI, licensing, and public-run instructions;
- excluded unrelated current-product code, secret-bearing files, backups, and private infrastructure.
- migrated the Legal Knowledge Base as files without importing its private Git history;
- replaced the private full-corpus generated TAP runtime with a synthetic fixture and reproducible local build path;
- removed private deployment addresses and excluded empty internal-baseline placeholders.

The underlying detector and scoring implementations otherwise retain their historical behavior.
