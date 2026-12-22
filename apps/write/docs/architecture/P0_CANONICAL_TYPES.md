# P0 Canonical Types Constitution

## Why this layer is constitutional law
P0 converts doctrine constraints into hard runtime/type contracts. Future doctrine engines cannot emit ad-hoc outputs because core packets, legal states, witness structures, baton structures, and receipt structures are fixed in code.

## Legal state contracts
- **Evidence states** are restricted to canonical union values: `PRESENT`, `ABSENT_EXPECTED`, `ABSENT_ACCEPTABLE`, `MISALIGNED`, `SUPPRESSED`, `FRAGMENTED`, `CONFLICTING`, `INSUFFICIENT_SCOPE`.
- **Truth states** are restricted to `TRUE`, `FALSE`, `BLOCKED`.
- **Resolution classes** are restricted to `STABLE`, `DEGRADED`, `CONTESTED`, `BLOCKED`, `CRITICAL`.
- Runtime guards exist for each contract; invalid values fail explicitly.

## Witness / absence / contradiction law packets
- `WitnessEvent` enforces deterministic event anchors: index positions, offsets, doctrine candidates, variable candidates, and derivation source.
- `QualifiedAbsenceEvent` preserves absence as evidence (never flattened to boolean false).
- `ContradictionEvent` preserves contradiction class and resolution impact for baton transfer.

## Baton law types
`DoctrineBaton` is doctrine-agnostic and requires:
- doctrinal identity/version
- forward refs (`upstreamBatonRefs`)
- backward trace lineage (`backwardTraceKeys`)
- digest coupling (`witnessDigest`, `reasoningDigest`, `receiptDigestRefs`)
- adjudication class (`resolutionClass`)
- doctrine payload extension slots (absence + contradiction carriage, context reset/timing/anchor states)

## Variable and doctrine packet law
- `VariableOutputPacket` locks variable-level legal contract: truth/evidence states, reason codes, witness/absence/contradiction chains, structural notes, lawful blocking reason, and baton contribution references.
- `DoctrineResultPacket` locks doctrine-level adjudication and baton emission contract.
- Types are future-safe without faking doctrine execution.

## Receipt and replay law types
- `ReceiptRecord` enforces complete dual hash columns across all payload domains.
- `ReceiptEnvelope` requires canonical payload snapshots + digest sets.
- `ReplayEnvelope` requires canonical input references, versions, digest refs, and explicit serialization policy metadata.

## Output envelope law
`FoundationalOutputEnvelope` defines the only lawful top-level shape for future engine phases:
- schema and version locks
- canonical and normalized inputs
- receipt/replay links
- invariant verdicts
- optional doctrine result packets (typed but not fabricated in P0)
