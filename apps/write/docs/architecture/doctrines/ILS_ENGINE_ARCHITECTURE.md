# ILS Engine Architecture

This doctrine domain implements deterministic ILS computation with doctrine-owned contracts, algorithm files, rollup, packetization, and baton continuity.

- Core doctrine metadata and reason code registry live under `src/verification/doctrines/ils/core`.
- Variable-specific algorithms exist per variable (compute/normalize/evidence/truth/explain).
- Rollup enforces canonical formulas for `ILS_base` and `ILS_final`.
- Packet builders emit doctrine packet, reasoning packet, and explanation packet.
- Baton builder generates ILS baton and CTS bridge for downstream handoff.
