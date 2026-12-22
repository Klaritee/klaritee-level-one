# P0 Canonical Serialization Constitution

## Deterministic serialization principles
Canonical serialization is constitutional, not utility behavior. The runtime enforces:
1. deterministic object-key ordering (lexicographic)
2. deterministic traversal across nested objects/arrays
3. scalar normalization prior to hashing
4. explicit array policy by path

## Normalization rules
- **Line endings**: all `CRLF`/`CR` normalize to `LF`.
- **Unicode**: normalize with `NFKC`.
- **Whitespace**: tab/form-feed/vertical-tab collapse to spaces, repeated spaces collapse, repeated blank lines collapse, trailing/leading whitespace trimmed.

## Array policy law
Arrays are never globally sorted. Policy is path-driven:
- `preserveOrderedArrayPaths`: arrays whose order is legal meaning (sequence evidence, witness chains).
- `sortAsSetArrayPaths`: arrays treated as doctrinal sets and sorted deterministically.
- non-listed arrays preserve incoming order.

This prevents accidental semantic flattening while still permitting deterministic set handling.

## Canonicalization flow
1. `assertCanonicalSerializable` rejects undefined values.
2. scalar normalization executes per policy.
3. array normalization executes by explicit path policy.
4. object keys are recursively sorted.
5. stable JSON string is emitted.

## Replayability implications
A canonical payload string is the legal hash target. Replayability law expects:
- same canonical payload + same versions + same policy metadata => same digests
- changed payload or version context => lawful digest divergence
