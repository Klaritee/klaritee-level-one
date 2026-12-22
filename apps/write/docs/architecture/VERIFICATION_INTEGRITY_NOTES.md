# Verification Integrity Notes

- Missing required round/dimension coverage is non-compliant by design.
- BLOCKED verdicts on required verification are non-compliant; they are not equivalent to PASS.
- Structural null detection is path-based (actual null values) and never based on substring scanning.
- Canonical key sorting uses locale-independent lexical ordering to preserve digest determinism.
- Receipt and replay completeness require all digest domains (`input`, `normalizedInput`, `witness`, `reasoning`, `output`, `doctrine`) with dual digests.
- ILS banding is contiguous over `[0,1]` to avoid score gaps and fallback misclassification.
- Runtime verification code must not import fixtures from `tests/...`; runtime fixtures belong to `src/...`.
