# IGI Schema Invariants

## Status
Mandatory / Enforcement Layer / Build Gate

## Purpose
The invariants define what must always remain true for any system, file, registry, extractor, signal packet, evaluator, rewrite routine, or explanation layer that claims compliance with IGI Emergent Schema and the Klaritee Logic Standard.

These are not coding preferences.
They are enforcement laws.

---

## Category I — Doctrine Integrity Invariants

### Invariant 1 — Every doctrine variable must be defined
No variable may exist without exact doctrinal definition.

Undefined variables are illegal placeholders.

### Invariant 2 — Every doctrine variable must have a witness path
If a doctrine variable cannot be traced to observables and witnesses, it may not be scored.

### Invariant 3 — Every doctrine variable must have expectation semantics
If absence can matter for the variable, the system must specify:
- what was expected
- where
- under what context

### Invariant 4 — No doctrine registry may be generic-topic based
Registries must be doctrine-variable based, not vague phrase bags.

---

## Category II — Witness Integrity Invariants

### Invariant 5 — Every witness must be structurally anchored
Every witness must preserve:
- sentence
- paragraph
- zone
- offset or exact span
- event class
- rule source

### Invariant 6 — Every witness must be legally classifiable
Witnesses may not float as raw detections.

They must become legal evidence states.

### Invariant 7 — Absence is first-class
If expected evidence does not appear, the system must create a qualified absence event rather than defaulting to null.

### Invariant 8 — Contradiction may be witnessed but not ignored
Contradictory states may coexist at witness time, but they may not survive indefinitely past resolution gates.

---

## Category III — Resolution Invariants

### Invariant 9 — No null outputs
Null is illegal in doctrine variables, evidence states, and truth states.

### Invariant 10 — No silent unknown
The system may not emit “unknown” as a stable final state.

Lawful non-resolution must be explicit and justified as blocked or non-claimable.

### Invariant 11 — Every proposition must resolve or block
This is the operational form of Para-Confirmed Logic.

### Invariant 12 — Every contradiction must collapse or block
No contradiction may accumulate as tolerated drift.

### Invariant 13 — Evasion must be detectable
If knowledge and behavior diverge beyond lawful tolerance, Para-Con Logic must be able to mark the detour.

---

## Category IV — Sequence Invariants

### Invariant 14 — Sentence order must be preserved
Many doctrine variables depend on where events occur, not merely whether they occur.

### Invariant 15 — Paragraph order must be preserved
Local and global structure may differ.

### Invariant 16 — Functional zones must be preserved
Opening, bridge, value, ask, and close distinctions are not optional.

### Invariant 17 — Recovery and drift must remain computable
Any implementation that destroys the ability to compute recovery, concentration, or drift is non-compliant.

---

## Category V — Explanation Invariants

### Invariant 18 — No explanation may exceed witness support
The user-facing “why” must be readable backward from witnesses.

### Invariant 19 — No score may precede witnessing
Scores are the last thing.

### Invariant 20 — No narrative may hide unresolved contradiction
If the field is blocked or contradictory, the explanation must show that condition.

---

## Category VI — Rewrite Invariants

### Invariant 21 — Rewrite must target witnessed failure domains
No rewrite may optimize generic style alone.

### Invariant 22 — Rewrite must preserve valid strengths
The rewrite system must preserve structurally valid strengths instead of flattening everything.

### Invariant 23 — Rewrite must not introduce untracked collateral damage
Every rewrite delta must remain doctrine-accountable.

---

## Category VII — Extension Invariants

### Invariant 24 — New doctrine must extend, not replace, the witness foundation
The schema must compound from inside rather than rebuild from outside.

### Invariant 25 — New constructs require new registry entries before new code
No code-first expansion.

### Invariant 26 — Calibration does not define doctrine
Examples calibrate witnessing precision.

They do not define what the system is looking for.

---

## Category VIII — Chunk Preamble Invariants
These should appear at the start of every implementation chunk.

1. Every doctrine variable must have a witness path.
2. Every witness path must terminate in a truth-state or lawful block.
3. Null is illegal.
4. Absence is evidence when expectation makes it meaningful.
5. Contradiction may be witnessed but may not accumulate.
6. Evasion must be detectable.
7. No output may exceed what the witness chain can defend.
8. No registry may be generic-topic based.
9. No score may precede witnessing.
10. No chunk may introduce architecture that drifts back toward legacy pattern categories.

---

## Enforcement Rule
A file, module, or chunk that violates any invariant is non-compliant and may not be merged into the system.

---

## Determination
These invariants are the anti-drift membrane of the system.

They are what stop future chunks from looking impressive while quietly abandoning the doctrine.
