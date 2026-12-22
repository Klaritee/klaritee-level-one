# Fix 1.7 — ILS Trace Packet Emission: Design Document

Status: **DESIGN ONLY — no implementation code may be written until this design is reviewed and approved.**

---

## 1. TypeScript Shape of the tracePacket Output Contract

### 1.1 Top-Level Trace Packet

```typescript
export interface ILSTracePacket {
  doctrineTrace: DoctrineTrace;
  variableTraces: Record<string, VariableTrace>;
  reasonTrace: ReasonTrace;
  batonTrace: BatonTrace;
}
```

The nine variable keys in `variableTraces` are: `rg`, `co`, `aa`, `vtf`, `to`, `sd`, `gc`, `cr`, `ib`.

### 1.2 DoctrineTrace

Captures every step of the doctrine-level rollup computed in `buildDoctrineRollup.ts`.

```typescript
export interface DoctrineTrace {
  ilsBaseStep: {
    inputs: {
      rg: number;   // output.rg.score
      co: number;   // output.co.score
      aa: number;   // output.aa.score
      vtf: number;  // output.vtf.score
      to: number;   // output.to.score
    };
    weights: {
      rg: 0.25;
      co: 0.20;
      aa: 0.20;
      vtf: 0.20;
      to: 0.15;
    };
    rawSum: number;          // weighted sum before clamp
    ilsBase: number;         // after clamp01
    source: 'computeILSBase';
  };

  ilsFinalStep: {
    ilsBase: number;
    adjustmentInputs: {
      sd: number;  // output.sd.score
      gc: number;  // output.gc.score
      cr: number;  // output.cr.score
    };
    adjustmentWeights: {
      sd: 0.15;
      gc: 0.10;
      cr: 0.10;
    };
    adjustmentMultiplier: number;  // 1 + 0.15*sd + 0.10*gc + 0.10*cr
    rawProduct: number;            // ilsBase * adjustmentMultiplier before clamp
    ilsFinal: number;              // after clamp01
    source: 'computeILSFinal';
  };

  bandStep: {
    ilsFinal: number;
    bandId: string;           // e.g. 'MODERATE_LOAD'
    bandMin: number;
    bandMax: number;
    source: 'classifyILSBand';
  };

  doctrineTruthStep: {
    ilsFinal: number;
    result: 'TRUE' | 'FALSE' | 'BLOCKED';
    appliedThresholds: {
      blockedMin: 0.8;
      trueMax: 0.4;
    };
    source: 'computeDoctrineTruth';
  };

  resolutionClassStep: {
    ilsFinal: number;
    result: 'GREEN' | 'AMBER' | 'RED';
    appliedThresholds: {
      redMin: 0.7;
      amberMin: 0.4;
    };
    source: 'computeResolutionClass';
  };

  doctrineReasonCodeStep: {
    variableReasonSources: Array<{
      variable: string;
      reasons: string[];
    }>;
    doctrineEscalations: Array<{
      reason: string;
      condition: string;
      fired: boolean;
    }>;
    finalCodes: string[];
    source: 'buildDoctrineReasonCodes';
  };
}
```

### 1.3 VariableTrace (per variable)

Each variable trace captures the full decision path inside a single `computeX` function.

```typescript
export interface VariableTrace {
  variableId: string;  // 'RG' | 'CO' | 'AA' | 'VTF' | 'TO' | 'SD' | 'GC' | 'CR' | 'IB'

  computeStep: {
    inputs: Record<string, number>;  // the exact named inputs from the contract
    intermediates: Record<string, number>;  // computed intermediate values before normalization
    formula: string;           // human-readable formula description
    preNormalize: number;      // raw score before normalizeX
    postNormalize: number;     // score after normalizeX (this becomes the final score)
    source: string;            // e.g. 'computeRG'
  };

  evidenceStep: {
    score: number;
    result: string;            // the EvidenceState string
    thresholdsCrossed: Array<{
      key: string;
      crossed: boolean;
      value: number;
      threshold: number;
    }>;
    source: string;            // e.g. 'classifyRGEvidence'
  };

  truthStep: {
    score: number;
    result: string;            // the TruthState string
    thresholdsCrossed: Array<{
      key: string;
      crossed: boolean;
      value: number;
      threshold: number;
    }>;
    source: string;            // e.g. 'resolveRGTruth'
  };

  reasonStep: {
    evaluatedConditions: Array<{
      reason: string;
      condition: string;
      fired: boolean;
    }>;
    emittedReasons: string[];
    source: string;            // e.g. 'computeRG'
  };
}
```

### 1.4 ReasonTrace

Aggregates reason code emission across all variables and doctrine rollup.

```typescript
export interface ReasonTrace {
  variableReasons: Array<{
    variableId: string;
    reasons: string[];
    conditions: Array<{
      reason: string;
      condition: string;
      fired: boolean;
    }>;
  }>;

  doctrineReasons: Array<{
    reason: string;
    condition: string;
    fired: boolean;
  }>;

  finalDoctrineReasonCodes: string[];
}
```

### 1.5 BatonTrace

Traces every field derivation in `buildILSBaton.ts` and `buildCTSBridge.ts`.

```typescript
export interface BatonTrace {
  batonFields: {
    contextResetState: {
      derivedFrom: 'output.cr.score';
      value: number;
    };
    timingObscurityState: {
      derivedFrom: 'output.to.score';
      value: number;
    };
    readerContextAnchorState: {
      derivedFrom: '1 - output.rg.score';
      value: number;
    };
    carryoverExpectationState: {
      derivedFrom: '1 - output.co.score';
      value: number;
    };
    burdenSignal: {
      derivedFrom: 'output.ib.score';
      value: number;
    };
  };

  backwardTraceRefs: {
    qualifiedAbsenceRefs: string[];
    contradictionRefs: string[];
    source: 'buildBackwardTraceRefs';
  };

  ctsBridge: {
    continuityState: {
      formula: '(readerContextAnchorState + carryoverExpectationState) / 2';
      value: number;
    };
    burdenSignal: number;
    reasonCodeRefs: string[];
    resolutionClass: string;
    source: 'buildCTSBridge';
  };
}
```

---

## 2. Function-to-Trace-Row Emission Mapping

This section specifies exactly which function emits which trace rows and what data each row contains.

### 2.1 Variable-Level Trace Emission

Each `computeX` function emits the trace data for one variable. There are nine functions, one per variable.

| Function | File | Emits | Row contents |
|----------|------|-------|--------------|
| `computeRG` | `algorithms/rg/computeRG.ts` | `variableTraces.rg.computeStep` | `inputs`: all 9 RGInputs fields. `intermediates`: `{ anchor, penalties }`. `formula`: `'(1 - anchor) * 0.55 + penalties * 0.45'`. `preNormalize`: raw value. `postNormalize`: after `normalizeRG`. |
| `computeCO` | `algorithms/co/computeCO.ts` | `variableTraces.co.computeStep` | `inputs`: all 6 COInputs fields. `intermediates`: `{ framing, penalties }`. `formula`: `'(1 - framing) * 0.6 + penalties * 0.4'`. |
| `computeAA` | `algorithms/aa/computeAA.ts` | `variableTraces.aa.computeStep` | `inputs`: all 9 AAInputs fields. `intermediates`: `{ clarity, penalties }`. `formula`: `'(1 - clarity) * 0.5 + penalties * 0.5'`. |
| `computeVTF` | `algorithms/vtf/computeVTF.ts` | `variableTraces.vtf.computeStep` | `inputs`: all 8 VTFInputs fields. `intermediates`: `{ translation, penalties }`. `formula`: `'(1 - translation) * 0.52 + penalties * 0.48'`. |
| `computeTO` | `algorithms/to/computeTO.ts` | `variableTraces.to.computeStep` | `inputs`: all 7 TOInputs fields. `intermediates`: `{ timing, penalties }`. `formula`: `'(1 - timing) * 0.55 + penalties * 0.45'`. |
| `computeSD` | `algorithms/sd/computeSD.ts` | `variableTraces.sd.computeStep` | `inputs`: all 5 SDInputs fields. `intermediates`: `{ sender, readerOffset }`. `formula`: `'sender - readerOffset + 0.5'`. |
| `computeGC` | `algorithms/gc/computeGC.ts` | `variableTraces.gc.computeStep` | `inputs`: all 8 GCInputs fields. `intermediates`: `{ abstractions, penalties }`. `formula`: `'abstractions * 0.6 + penalties * 0.4'`. |
| `computeCR` | `algorithms/cr/computeCR.ts` | `variableTraces.cr.computeStep` | `inputs`: all 4 CRInputs fields. `intermediates`: `{ reset }`. `formula`: `'reset'`. |
| `computeIB` | `algorithms/ib/computeIB.ts` | `variableTraces.ib.computeStep` | `inputs`: all 15 IBInputs fields. `intermediates`: `{ base, supporting, escalators }`. `formula`: `'base * 0.55 + supporting * 0.15 + escalators * 0.3'`. |

Each `computeX` also emits `variableTraces.X.evidenceStep`, `variableTraces.X.truthStep`, and `variableTraces.X.reasonStep` from the classifier, resolver, and reason-code logic that already runs inside the function.

### 2.2 Evidence and Truth Trace Emission

| Function | File | Emits | Row contents |
|----------|------|-------|--------------|
| `classifyRGEvidence` (delegates to `classifyEvidenceByScore`) | `algorithms/rg/classifyRGEvidence.ts` via `algorithms/shared.ts` | `variableTraces.rg.evidenceStep` | `score`, `result` (EvidenceState), `thresholdsCrossed` from `ILS_THRESHOLDS.evidence` (`strong: 0.3`, `weak: 0.6`, `severe: 0.8`). |
| `resolveRGTruth` (delegates to `resolveTruthByScore`) | `algorithms/rg/resolveRGTruth.ts` via `algorithms/shared.ts` | `variableTraces.rg.truthStep` | `score`, `result` (TruthState), `thresholdsCrossed` from `ILS_THRESHOLDS.truth` (`trueMax: 0.4`, `blockedMin: 0.8`). |

The same pattern applies to all nine variables. The `classifyEvidenceWithThresholds` and `resolveTruthWithThresholds` functions already exist in `shared.ts` and return `{ state, thresholdRows }` — these are the data sources for the evidence and truth trace steps.

### 2.3 Reason Code Trace Emission (per variable)

Each `computeX` function contains explicit `if` conditions that add reason codes. The trace captures whether each condition fired.

Example from `computeRG`:
- Condition 1: `score >= 0.6` → emits `ILS_HIGH_RELEVANCE_GAP`
- Condition 2: `i.categoryOnlyTargetingPenalty > 0.6` → emits `ILS_ROLE_CONTEXT_FLATTENED`
- Condition 3: `i.genericOpenerPenalty > 0.6` → emits `ILS_OPENING_SPECIFICITY_WEAK`

The trace row records each condition, whether it fired, and which reason code it would emit.

### 2.4 Doctrine-Level Trace Emission

| Function | File | Emits | Row contents |
|----------|------|-------|--------------|
| `computeILSBase` | `rollup/computeILSBase.ts` | `doctrineTrace.ilsBaseStep` | Five variable scores, five weights from `ILS_BASE_WEIGHTS`, raw weighted sum, clamped result. |
| `computeILSFinal` | `rollup/computeILSFinal.ts` | `doctrineTrace.ilsFinalStep` | `ilsBase`, three adjustment scores (SD, GC, CR), three weights from `ILS_ADJUSTMENT_WEIGHTS`, `adjustmentMultiplier`, raw product, clamped `ilsFinal`. |
| `classifyILSBand` | `rollup/classifyILSBand.ts` | `doctrineTrace.bandStep` | `ilsFinal`, matched band id, band min, band max. |
| `computeDoctrineTruth` | `rollup/computeDoctrineTruth.ts` | `doctrineTrace.doctrineTruthStep` | `ilsFinal`, result TruthState, threshold values (`blockedMin: 0.8`, `trueMax: 0.4`). |
| `computeResolutionClass` | `rollup/computeResolutionClass.ts` | `doctrineTrace.resolutionClassStep` | `ilsFinal`, result class, threshold values (`redMin: 0.7`, `amberMin: 0.4`). |
| `buildDoctrineReasonCodes` | `rollup/buildDoctrineReasonCodes.ts` | `doctrineTrace.doctrineReasonCodeStep` | Variable-sourced reasons, four doctrine escalation conditions (`ilsFinal >= 0.6`, `ilsFinal >= 0.85`, `aa.score >= 0.8 && vtf.score >= 0.8`, `rg.evidenceState === 'CONFLICTING' \|\| co.evidenceState === 'CONFLICTING'`), whether each fired, final merged code list. |

### 2.5 Baton Trace Emission

| Function | File | Emits | Row contents |
|----------|------|-------|--------------|
| `buildILSBaton` | `baton/buildILSBaton.ts` | `batonTrace.batonFields` | Each field with its derivation formula and value. |
| `buildBackwardTraceRefs` | `baton/buildBackwardTraceRefs.ts` | `batonTrace.backwardTraceRefs` | `qualifiedAbsenceRefs` (variables with ABSENT_EXPECTED or INSUFFICIENT_SCOPE), `contradictionRefs` (variables with CONFLICTING). |
| `buildCTSBridge` | `baton/buildCTSBridge.ts` | `batonTrace.ctsBridge` | `continuityState` formula and value, `burdenSignal`, `reasonCodeRefs`, `resolutionClass`. |

---

## 3. Wiring Strategy — No Mutation of Existing Return Types

### 3.1 Core Principle

Trace emission is **additive**. No existing function signature, return type, or test contract is changed. Trace data is assembled as a **parallel structure** built from the same inputs and outputs the engine already produces.

### 3.2 Implementation Architecture

A new function `buildILSTracePacket` will be created. It takes the same inputs and outputs that already flow through the engine, and constructs the `ILSTracePacket` from them.

```
runILSKernel(input)
  ├── variables = runILSAlgorithm(input)          // unchanged
  ├── doctrinePacket = buildDoctrinePacket(variables)  // unchanged
  ├── ctsBridge = buildCTSBridge(doctrinePacket.baton) // unchanged
  └── tracePacket = buildILSTracePacket(input, variables, doctrinePacket, ctsBridge)  // NEW
```

### 3.3 Why This Does Not Mutate Existing Types

- `VariableOutput` is unchanged — `subcomponentReadout` and `thresholdReadout` already provide the raw data needed for variable traces.
- `DoctrinePacket` is unchanged — it already contains `ilsBase`, `ilsFinal`, `adjustmentMultiplier`, `band`, `doctrineTruthState`, `resolutionClass`, `doctrineReasonCodes`.
- `ILSBaton` is unchanged — it already contains all baton field values.
- `CTSBridge` is unchanged.
- `ILSAlgorithmOutput` is unchanged.

The `buildILSTracePacket` function reads from these existing structures and from the original `ILSInputContract` to reconstruct the decision path. It does not require any function to return additional data.

### 3.4 What Changes in runILSKernel

`runILSKernel.ts` gains one new line and one new field in its return value:

```typescript
// BEFORE (current):
return { variables, doctrinePacket, ctsBridge, adjustmentMultiplier, variableReadouts };

// AFTER:
const tracePacket = buildILSTracePacket(input, variables, doctrinePacket, ctsBridge);
return { variables, doctrinePacket, ctsBridge, adjustmentMultiplier, variableReadouts, tracePacket };
```

The return type is inferred. No existing consumer breaks because the new field is additive.

### 3.5 Reconstructing Intermediate Values

The `buildILSTracePacket` function must recompute intermediate values (e.g., `anchor`, `penalties` in RG) because compute functions do not currently return them. This is acceptable because:

1. All inputs are deterministic and available from `ILSInputContract`.
2. The formulas are pure functions with no side effects.
3. Recomputation produces identical values — determinism is guaranteed (see Section 4).
4. No existing function is modified.

The alternative — modifying each compute function to return intermediates — would mutate `VariableOutput` and break tests. Recomputation is the correct approach for a non-breaking additive trace.

### 3.6 Test Compatibility

All existing tests continue to pass because:
- No existing type is widened or narrowed.
- No existing function signature changes.
- The `tracePacket` field is new and not asserted by any current test.
- New tests will be added specifically for trace content verification.

---

## 4. Determinism Guarantee

### 4.1 Requirement

Same `ILSInputContract` must produce an identical `ILSTracePacket` on every invocation, regardless of execution environment, locale, or timing.

### 4.2 Why Determinism Holds

Every value in the trace packet derives from one of:

1. **Input contract values** — numbers from `ILSInputContract`, which are the fixed inputs to the run.
2. **Constants** — `ILS_BASE_WEIGHTS`, `ILS_ADJUSTMENT_WEIGHTS`, `ILS_THRESHOLDS`, `VARIABLE_SEVERITY_THRESHOLD`. These are `as const` literals.
3. **Pure arithmetic** — addition, multiplication, division, `Math.max`, `clamp01`. No randomness, no Date, no process state.
4. **Deterministic string comparisons** — threshold crossing checks, evidence state string matching.
5. **Source function names** — hardcoded string literals.

### 4.3 What the Trace Packet Does NOT Contain

- No timestamps.
- No random identifiers.
- No environment-dependent values (locale, timezone, platform).
- No execution order markers (the engine is single-threaded and sequential).
- No references to external state.

### 4.4 Verification Method

A test will assert that `buildILSTracePacket(input, variables, doctrinePacket, ctsBridge)` called twice with identical arguments produces `JSON.stringify`-identical output.

---

## 5. Exact File Changes Required for Implementation

### 5.1 New Files

| File | Purpose |
|------|---------|
| `src/verification/doctrines/ils/trace/buildILSTracePacket.ts` | Main trace assembly function. Takes `(input, variables, doctrinePacket, ctsBridge)` and returns `ILSTracePacket`. |
| `src/verification/doctrines/ils/trace/buildVariableTrace.ts` | Per-variable trace builder. Contains the intermediate-value recomputation logic for each of the 9 variables. |
| `src/verification/doctrines/ils/trace/buildDoctrineTrace.ts` | Doctrine-level trace builder. Reconstructs ILS base, ILS final, band, truth, resolution class, and reason code steps. |
| `src/verification/doctrines/ils/trace/buildReasonTrace.ts` | Reason code aggregation trace builder. Captures per-variable and doctrine-level reason emission. |
| `src/verification/doctrines/ils/trace/buildBatonTrace.ts` | Baton and CTS bridge trace builder. |
| `src/verification/doctrines/ils/contracts/traceContracts.ts` | All TypeScript interfaces defined in Section 1 of this document: `ILSTracePacket`, `DoctrineTrace`, `VariableTrace`, `ReasonTrace`, `BatonTrace`, and all nested types. |

### 5.2 Modified Files

| File | Change |
|------|--------|
| `src/verification/doctrines/ils/contracts/outputs.ts` | Add `import` and re-export of `ILSTracePacket` from `traceContracts.ts`. No existing types modified. |
| `src/verification/doctrines/ils/engine/runILSKernel.ts` | Add `import { buildILSTracePacket }` call and include `tracePacket` in return object. Existing return fields unchanged. |

### 5.3 Detailed Change Description Per Modified File

#### `runILSKernel.ts`

Current:
```typescript
export const runILSKernel = (input: ILSInputContract) => {
  const variables = runILSAlgorithm(input);
  const doctrinePacket = buildDoctrinePacket(variables);
  const ctsBridge = buildCTSBridge(doctrinePacket.baton);
  const adjustmentMultiplier = doctrinePacket.adjustmentMultiplier;
  const variableReadouts = Object.fromEntries(
    Object.entries(variables).map(([key, v]) => [key, {
      subcomponentReadout: v.subcomponentReadout,
      thresholdReadout: v.thresholdReadout,
    }]),
  );
  return { variables, doctrinePacket, ctsBridge, adjustmentMultiplier, variableReadouts };
};
```

After:
```typescript
import { buildILSTracePacket } from '../trace/buildILSTracePacket';

export const runILSKernel = (input: ILSInputContract) => {
  const variables = runILSAlgorithm(input);
  const doctrinePacket = buildDoctrinePacket(variables);
  const ctsBridge = buildCTSBridge(doctrinePacket.baton);
  const adjustmentMultiplier = doctrinePacket.adjustmentMultiplier;
  const variableReadouts = Object.fromEntries(
    Object.entries(variables).map(([key, v]) => [key, {
      subcomponentReadout: v.subcomponentReadout,
      thresholdReadout: v.thresholdReadout,
    }]),
  );
  const tracePacket = buildILSTracePacket(input, variables, doctrinePacket, ctsBridge);
  return { variables, doctrinePacket, ctsBridge, adjustmentMultiplier, variableReadouts, tracePacket };
};
```

#### `contracts/outputs.ts`

Add at the end of the file:
```typescript
export type { ILSTracePacket } from './traceContracts';
```

No existing interfaces modified.

### 5.4 Files NOT Changed

The following files are explicitly NOT modified:

- All 9 `computeX.ts` files — trace recomputes intermediates from inputs.
- All 9 `classifyXEvidence.ts` files — trace reads from existing `thresholdReadout`.
- All 9 `resolveXTruth.ts` files — trace reads from existing `thresholdReadout`.
- All 9 `normalizeX.ts` files — trace calls normalize functions to get pre/post values.
- `algorithms/shared.ts` — not modified.
- `rollup/buildDoctrineRollup.ts` — trace reads from `doctrinePacket` fields.
- `rollup/computeILSBase.ts` — trace recomputes from variable scores and constants.
- `rollup/computeILSFinal.ts` — trace reads from `doctrinePacket.ilsBase`, `.ilsFinal`, `.adjustmentMultiplier`.
- `rollup/classifyILSBand.ts` — trace reads from `doctrinePacket.band`.
- `rollup/computeDoctrineTruth.ts` — trace reads from `doctrinePacket.doctrineTruthState`.
- `rollup/computeResolutionClass.ts` — trace reads from `doctrinePacket.resolutionClass`.
- `rollup/buildDoctrineReasonCodes.ts` — trace reads from `doctrinePacket.doctrineReasonCodes`.
- `baton/buildILSBaton.ts` — trace reads from `doctrinePacket.baton`.
- `baton/buildBackwardTraceRefs.ts` — trace reads from `doctrinePacket.baton` fields.
- `baton/buildCTSBridge.ts` — trace reads from `ctsBridge` return value.
- `packets/buildDoctrinePacket.ts` — not modified.
- `packets/buildVariablePacket.ts` — not modified.
- `contracts/packets.ts` — not modified.
- `engine/runILSAlgorithm.ts` — not modified.
- `engine/runILSEngine.ts` — not modified (receives tracePacket via kernel return).

### 5.5 New Test Files

| File | Purpose |
|------|---------|
| `tests/verification/doctrines/ils/trace/tracePacketEmission.test.ts` | Verifies trace packet is present in kernel output. |
| `tests/verification/doctrines/ils/trace/tracePacketDeterminism.test.ts` | Verifies identical inputs produce identical trace output. |
| `tests/verification/doctrines/ils/trace/variableTraceContent.test.ts` | Verifies each variable trace contains correct intermediates, evidence steps, truth steps, and reason steps. |
| `tests/verification/doctrines/ils/trace/doctrineTraceContent.test.ts` | Verifies doctrine trace steps match actual rollup computation. |
| `tests/verification/doctrines/ils/trace/batonTraceContent.test.ts` | Verifies baton trace fields match baton output. |

---

## End of Design Document

This document defines the complete output contract, emission mapping, wiring strategy, determinism guarantee, and implementation plan for ILS trace packet emission.

No implementation code has been written.
Implementation may not begin until this design is reviewed and approved.
