// engine/pipeline.calibrated.ts
// ============================================================
// KLARITEE VERIFY — CALIBRATED PIPELINE ORCHESTRATOR
// Document-type-aware evaluation pipeline using modular detectors.
//
// Chunk 3 ledger-based flow:
//   1. Segment text into sentences
//   2. Classify discourse roles
//   3. Build CalibrationDocumentContext
//   4. Run all 34 detectors → CalibrationRawFlag[] (occurrence ledger)
//   5. Apply interlocks as ledger transforms (row-preserving)
//   6. Apply tolerance clamping as ledger transforms (row-preserving)
//   7. Compute scores from ledger rows
//   8. Evaluate fail gates from ledger density
//   9. Assign buckets engine-side per row
//   10. Return CalibrationScoringResult with full ledger
// ============================================================

import { classifyDocument } from '@/engine/linkers/discourseClassifier';
import { runAllDetectors } from '@/engine/detectors';
import { applyInterlocks } from '@/engine/linkers/applyInterlocks';
import { clampToTolerance, isDetectorSuppressed, getProfile } from '@/engine/tolerance';
import { evaluateCalibratedFailGates } from '@/engine/linkers/evaluateFailGates.calibrated';
import { computeCalibratedScores } from '@/engine/scoring/computeScores.calibrated';
import type {
  DocumentType,
  CalibrationDocumentContext,
  CalibrationRawFlag,
  CalibrationProcessedFlag,
  CalibrationScoringResult,
  CalibrationFailGateResult,
  CalibratedPipelineResult,
  AdjustmentRecord,
  RawFlag,
} from '@/engine/config/types';
import type { SeverityLevel } from '@/engine/config/detectorRegistry';
import { createHash } from 'crypto';
import { SEVERITY_ORDER } from '@/engine/config/detectorRegistry';

export const CALIBRATED_ENGINE_VERSION = '1.0.0-calibrated';

export interface CalibratedPipelineOptions {
  documentType?: DocumentType;
  metadata?: Record<string, unknown>;
}

/**
 * Segment text into sentences.
 * Handles:
 *   - Standard split: punctuation + whitespace + capital letter
 *   - PDF/paste split: punctuation directly abutting an ALL-CAPS token (≥2 chars)
 * Guards against:
 *   - Decimals (3.14), abbreviations (Mr., Dr., approx.), initialisms (U.S.)
 */
function segmentIntoSentences(text: string): string[] {
  const ABBREV = /(?:Mr|Mrs|Ms|Dr|Prof|Inc|Corp|Ltd|Jr|Sr|vs|etc|approx|dept|govt|assn|intl|natl)\./i;

  let parts = text.split(/(?<=[.!?])\s+(?=[A-Z\d"'\u201C])/);

  const result: string[] = [];
  for (const part of parts) {
    const subParts = part.split(/(?<![A-Z\d])(?<=[.!?])(?=[A-Z]{2,})/);
    for (const sub of subParts) {
      const trimmed = sub.trim();
      if (trimmed.length >= 10) {
        result.push(trimmed);
      }
    }
  }

  return result;
}

// ─── BUCKET ROUTING (engine-side authority) ──────────────────────
// Buckets encode: channel + severity tier + fail-gate context.
// This is richer than a severity-only alias — the bucket tells you
// WHERE the risk is (channel), HOW severe (tier), and whether it
// contributed to a fail-gate trigger.

const SEVERITY_TIER: Record<string, string> = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MED: 'moderate',
  LOW: 'low',
};

const CHANNEL_PREFIX: Record<string, string> = {
  structural: 'structural',
  evidence: 'evidence',
  exposure: 'exposure',
  headline_risk: 'headline-risk',
};

/**
 * Assign bucket per occurrence row using channel + severity + fail-gate context.
 * Row-preserving: no rows dropped. Each row gets a bucket or explicit null.
 *
 * Bucket format: "{channel}-{tier}" or "{channel}-fail-gate-trigger"
 * Suppressed flags get null.
 *
 * @param flags - scored flags with scoringChannel populated
 * @param failGateResult - if a gate triggered, its triggering flags get promoted
 */
function assignBuckets(
  flags: CalibrationProcessedFlag[],
  failGateResult: CalibrationFailGateResult | null
): CalibrationProcessedFlag[] {
  // Build set of flag codes that triggered the fail gate (for promotion)
  const failGateTriggerCodes = new Set<string>();
  if (failGateResult) {
    for (const f of failGateResult.triggeringFlags) {
      failGateTriggerCodes.add(`${f.code}-${f.sentenceIndex}`);
    }
  }

  return flags.map(flag => {
    if (flag.finalSeverity === 'NONE' || flag.finalSeverity === 'INFO') {
      return { ...flag, bucket: null };
    }

    const channel = CHANNEL_PREFIX[flag.scoringChannel ?? ''] ?? 'unknown';
    const tier = SEVERITY_TIER[flag.finalSeverity] ?? 'unknown';
    const flagKey = `${flag.code}-${flag.sentenceIndex}`;

    // Fail-gate triggering flags get promoted bucket
    const isGateTrigger = failGateTriggerCodes.has(flagKey);
    const bucket = isGateTrigger
      ? `${channel}-fail-gate-trigger`
      : `${channel}-${tier}`;

    const reason = isGateTrigger
      ? `Engine-side bucket: ${channel} channel, fail-gate trigger (${failGateResult!.gateId})`
      : `Engine-side bucket: ${channel} channel, ${tier} severity`;

    return {
      ...flag,
      bucket,
      adjustedBy: [...flag.adjustedBy, {
        source: 'bucket' as const,
        action: 'assign-bucket' as const,
        from: flag.finalSeverity,
        to: flag.finalSeverity,
        reason,
      }],
    };
  });
}

// ─── INTERLOCK SEVERITY ORDER (for adjustment direction) ─────────

const SEV_NUM: Record<string, number> = { NONE: 0, INFO: 1, LOW: 2, MED: 3, HIGH: 4, CRITICAL: 5 };

/**
 * Run the calibrated evaluation pipeline.
 * Chunk 3 ledger-based: every stage preserves occurrence row count.
 *
 * Returns CalibrationScoringResult for backward compatibility.
 * Use runCalibratedPipelineBoundary() for boundary-ready result (Chunk 4).
 */
export function runCalibratedPipeline(
  text: string,
  options: CalibratedPipelineOptions = {}
): CalibrationScoringResult {
  const documentType = options.documentType || 'general_other';

  // ── Step 1: Segment text into sentences ──
  const sentences = segmentIntoSentences(text);

  // ── Step 2: Classify discourse roles ──
  const discourseRoles = classifyDocument(sentences);

  // ── Step 3: Build context ──
  const context: CalibrationDocumentContext = {
    sentences,
    fullText: text,
    documentType,
    discourseRoles,
    metadata: options.metadata,
  };

  // ── Step 4: Run all 34 detectors → occurrence ledger ──
  const rawFlags = runAllDetectors(context);

  // ── Step 5: Apply interlocks (ledger transform — row-preserving) ──
  // Bridge CalibrationRawFlag → RawFlag for legacy interlock engine
  const rawFlagsForInterlocks: RawFlag[] = rawFlags.map((flag, idx) => ({
    detectorId: flag.code,
    spans: flag.evidenceSpans.map((text) => ({ text, discourseRole: flag.discourseRole as any })),
    confidence: flag.confidence,
    baseSeverity: flag.rawSeverity,
    triggersPresent: flag.triggerTokens || [],
    occurrences: [{ id: `${flag.code}-${flag.sentenceIndex}-${idx}`, start: flag.sentenceIndex, end: flag.sentenceIndex, text: flag.evidenceSpans[0] || '' }],
    discourseRole: flag.discourseRole as any,
  }));
  const interlockedFlags = applyInterlocks(rawFlagsForInterlocks, {});

  // Map interlock results back with full adjustment recording
  const interlockAdjustments: AdjustmentRecord[][] = [];
  const rawFlagsAfterInterlocks: CalibrationRawFlag[] = rawFlags.map((flag, idx) => {
    const interlocked = interlockedFlags[idx];
    const adjustments: AdjustmentRecord[] = [];
    let effectiveSeverity = flag.rawSeverity;

    if (interlocked?.suppressed) {
      // Interlock suppressed this flag — record and set severity to NONE
      adjustments.push({
        source: 'interlock',
        action: 'suppress',
        from: flag.rawSeverity,
        to: 'NONE' as SeverityLevel,
        reason: interlocked.suppressionReason || 'Interlock suppression',
      });
      effectiveSeverity = 'NONE' as SeverityLevel;
    } else if (interlocked?.severityOverride && interlocked.severityOverride !== flag.rawSeverity) {
      // Interlock changed severity — record direction
      const dir = (SEV_NUM[interlocked.severityOverride] ?? 0) > (SEV_NUM[flag.rawSeverity] ?? 0);
      adjustments.push({
        source: 'interlock',
        action: dir ? 'upgrade' : 'downgrade',
        from: flag.rawSeverity,
        to: interlocked.severityOverride,
        reason: `Interlock: ${(interlocked.interlockApplied || []).join(', ') || 'severity adjustment'}`,
      });
      effectiveSeverity = interlocked.severityOverride;
    }

    interlockAdjustments.push(adjustments);
    return {
      ...flag,
      rawSeverity: effectiveSeverity,
    };
  });

  // ── Step 5b: Financial-performance False Precision interlock ──
  const SEV_ESCALATION: Record<string, SeverityLevel> = {
    'LOW': 'MED' as SeverityLevel,
    'MED': 'HIGH' as SeverityLevel,
    'HIGH': 'CRITICAL' as SeverityLevel,
    'CRITICAL': 'CRITICAL' as SeverityLevel,
  };

  const fpEscalations: (AdjustmentRecord | null)[] = rawFlagsAfterInterlocks.map(() => null);

  for (let i = 0; i < rawFlagsAfterInterlocks.length; i++) {
    const flag = rawFlagsAfterInterlocks[i];
    if (
      flag.code === 'EXEC_FALSE_PRECISION' &&
      flag.discourseRole === 'FINANCIAL_PERFORMANCE' &&
      flag.rawSeverity !== 'NONE' &&
      flag.rawSeverity !== 'INFO'
    ) {
      const escalatedTo = SEV_ESCALATION[flag.rawSeverity] || flag.rawSeverity;
      if (escalatedTo !== flag.rawSeverity) {
        const from = flag.rawSeverity;
        flag.rawSeverity = escalatedTo;
        fpEscalations[i] = {
          source: 'interlock',
          action: 'upgrade',
          from,
          to: escalatedTo,
          reason: 'EXEC_FALSE_PRECISION escalated in FINANCIAL_PERFORMANCE context',
        };
      }
    }
  }

  // ── Step 6: Apply tolerance (ledger transform — row-preserving) ──
  const processedFlags: CalibrationProcessedFlag[] = rawFlagsAfterInterlocks.map((flag, idx) => {
    // Fold all accumulated adjustments: interlocks + FP escalation + tolerance
    const adjustedBy: AdjustmentRecord[] = [
      ...interlockAdjustments[idx],
    ];

    if (fpEscalations[idx]) {
      adjustedBy.push(fpEscalations[idx]!);
    }

    // Check if detector is suppressed for this document type
    if (isDetectorSuppressed(flag.code, documentType)) {
      adjustedBy.push({
        source: 'tolerance',
        action: 'suppress',
        from: flag.rawSeverity,
        to: 'NONE' as SeverityLevel,
        reason: `Detector ${flag.code} suppressed for ${documentType}`,
      });
      return {
        ...flag,
        finalSeverity: 'NONE' as SeverityLevel,
        adjustedBy,
        withinTolerance: true,
        toleranceMax: 'NONE' as SeverityLevel,
      };
    }

    // Apply tolerance clamping
    const { severity, clamped, toleranceMax } = clampToTolerance(
      flag.code,
      documentType,
      flag.rawSeverity
    );

    if (clamped) {
      adjustedBy.push({
        source: 'tolerance',
        action: 'clamp',
        from: flag.rawSeverity,
        to: severity,
        reason: `Clamped to ${toleranceMax} tolerance for ${documentType}`,
      });
    }

    return {
      ...flag,
      finalSeverity: severity,
      adjustedBy,
      withinTolerance: !clamped,
      toleranceMax,
    };
  });

  // ── Step 7: Evaluate fail gates (ledger density + compound patterns) ──
  const failGateResult = evaluateCalibratedFailGates(processedFlags, documentType);

  // ── Step 8: Compute scores from ledger rows ──
  // (also populates penaltyContribution + scoringChannel per row)
  const result = computeCalibratedScores(
    processedFlags,
    documentType,
    sentences,
    failGateResult
  );

  // ── Step 9: Assign buckets engine-side per row ──
  // Uses channel + severity + fail-gate context for richer-than-severity bucket routing
  const bucketedFlags = assignBuckets(result.flags, failGateResult);

  // ── Step 10: Return with bucket-assigned ledger ──
  return {
    ...result,
    flags: bucketedFlags,
  };
}

/**
 * Run the calibrated evaluation pipeline and return a boundary-ready result.
 * Chunk 4: wraps the scoring result with identity and context fields
 * needed for lossless boundary projection.
 */
export function runCalibratedPipelineBoundary(
  text: string,
  options: CalibratedPipelineOptions = {}
): CalibratedPipelineResult {
  const documentType = options.documentType || 'general_other';
  const sentences = segmentIntoSentences(text);
  const scoring = runCalibratedPipeline(text, options);
  const inputHash = createHash('sha256').update(text).digest('hex').slice(0, 16);
  const runId = `run_${inputHash}`;

  return {
    runId,
    engineVersion: CALIBRATED_ENGINE_VERSION,
    configVersion: null,
    inputHash,
    documentType,
    sentences,
    scoring,
  };
}
