# Source snapshots

This repository was assembled from exact historical Klaritee source snapshots on December 10, 2026.

| Level One application | Source | Source commit |
| --- | --- | --- |
| Checkpoint V0 | `Klaritee/Klaritee-UI` | `1e58bfff7a50646874369bd544164651cf9c2474` |
| Verify Reference and Contracts Reference | `Klaritee/klaritee-verify` | `1ca90624d67c6bd5fa0f8267aa2807735bcc11d6` |

Release-specific changes are intentionally narrow:

- placed the applications in one repository;
- removed account, database, and API-key requirements from the public analysis routes;
- disabled external LLM execution in the public Contract endpoint;
- restored the original 37 active Contract detectors;
- made run identifiers and operational metadata deterministic;
- added repeatability checks, CI, licensing, and public-run instructions;
- excluded unrelated current-product code, secret-bearing files, backups, and private infrastructure.

The underlying detector and scoring implementations otherwise retain their historical behavior.
