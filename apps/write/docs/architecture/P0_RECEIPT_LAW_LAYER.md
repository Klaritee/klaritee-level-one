# P0 Receipt Law Layer

## Dual-attestation model
Every receipt domain is dual-attested:
- **Primary**: SHA-256
- **Secondary**: SHA3-512

This protects against single-algorithm trust monoculture and creates stronger audit survivability.

## Why SHA-256 + SHA3-512
Both are standard, widely implemented cryptographic primitives available via Node.js crypto without custom implementations. P0 forbids homemade digest algorithms.

## Canonical hashing flow
1. Build canonical payload strings via canonical serialization.
2. Compute dual digests per domain (`input`, `normalizedInput`, `witness`, `reasoning`, `output`, `doctrine`).
3. Build `ReceiptRecord` from digest set.
4. Build `ReceiptEnvelope` containing record + canonical payload snapshots + digests.
5. Validate envelope completeness (algorithms, digests, payload presence).

## Digest set model
Each domain emits `{ primary, secondary }`. Receipt record denormalizes these into explicit columns for audit readability and strict completeness checks.

## Receipt envelope structure
`ReceiptEnvelope` carries:
- schema version lock
- full receipt record
- all canonical payload strings used for hashing
- normalized digest map by domain

## Replay envelope structure
Replay envelope carries:
- canonical and normalized input payloads
- schema/engine/doctrine versions
- serialization policy metadata
- digest algorithms and digest refs

This makes rerun verification possible without implying a completed replay engine.

## Versioning and audit implications
Receipts are version-aware. A doctrine version change is not a benign metadata update; it is part of lawful replay context. Auditors can distinguish payload drift from version drift using structured digest sets.
