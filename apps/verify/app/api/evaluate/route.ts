// app/api/evaluate/route.ts
// ============================================================
// KLARITEE VERIFY — EVALUATION ROUTE (Chunk 4: Boundary Truth)
//
// Flow:
//   1. Run calibrated pipeline (boundary-ready)
//   2. Project calibrated boundary result
//   3. Persist through adapter
//   4. Return authoritative calibrated object
//   5. Legacy projection derived from calibrated boundary only
// ============================================================

import { NextResponse } from "next/server";
import { runCalibratedPipelineBoundary } from "@/engine/pipeline.calibrated";
import { projectCalibratedResult } from "@/engine/boundary/projectCalibratedResult";
import { getUserFacingName } from "@/engine/config/detectorRegistry";
import type { DocumentType, CalibrationScoringResult } from "@/engine/config/types";
import type { CalibratedBoundaryResult } from "@/engine/boundary/types";
import { generateChecklist } from "@/engine/utils/checklist-generator";

// Force Node runtime (required for crypto, fs, etc.)
export const runtime = "nodejs";

// ── CORS headers for Chrome extension + API clients ──
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// ── Valid values for source and document_type ──
const VALID_SOURCES = [
  'claude', 'chatgpt', 'harvey', 'copilot', 'gemini',
  'other_ai', 'user', 'Outlook', 'unknown', 'palantir'
];

const VALID_DOC_TYPES = [
  'client_memo', 'legal_brief', 'investor_update', 'earnings_communication',
  'internal_policy', 'compliance', 'press_release', 'board_communication',
  'regulatory_filing', 'marketing_copy', 'general_other',
  // Legacy values (mapped to general_other internally)
  'Email', 'Email Draft', 'general', 'unknown'
];

// Map incoming document type values to calibration DocumentType
const CALIBRATION_DOC_TYPE_MAP: Record<string, DocumentType> = {
  'client_memo': 'client_memo',
  'legal_brief': 'legal_brief',
  'investor_update': 'investor_update',
  'earnings_communication': 'earnings_communication',
  'internal_policy': 'internal_policy',
  'compliance': 'compliance',
  'press_release': 'press_release',
  'board_communication': 'board_communication',
  'regulatory_filing': 'regulatory_filing',
  'marketing_copy': 'marketing_copy',
  'general_other': 'general_other',
  // Legacy mappings
  'general': 'general_other',
  'unknown': 'general_other',
  'Email': 'general_other',
  'Email Draft': 'general_other',
};

function mapToCalibrationDocType(docType: string): DocumentType {
  return CALIBRATION_DOC_TYPE_MAP[docType] || 'general_other';
}

// ── Legacy projection (one-way, derived from calibrated boundary only) ──

type LegacyEvaluateResponse = {
  lens: string;
  verdict: string;
  reasons: Array<{
    code: string;
    severity: string;
    severity_raw: number | null;
    why: string;
    evidence: string[];
    tags: string[];
    occurrences: Array<{
      id: string;
      start: number | null;
      end: number | null;
      text: string;
    }>;
    userLabel: string;
    sentenceIndex: number | null;
    discourseRole: string | null;
    adjustedBy: Array<{ source: string; action: string; from: string | null; to: string | null; reason: string | null }>;
    penaltyContribution: number | null;
  }>;
  scores: {
    structural_integrity: number;
    evidence_support: number;
    exposure_risk: number;
  };
  thresholds_triggered: string[];
  receipt: {
    run_id: string;
    engine_version: string;
    timestamp_utc: string;
    input_hash: string | null;
  };
  calibrated?: {
    composite: number;
    structural: number;
    evidence: number;
    exposure: number;
    headlineRisk: {
      score: number;
      flaggedSentences: Array<{
        sentenceIndex: number;
        text: string;
        severity: string;
        explanation: string;
      }>;
    };
    failGate: {
      gateId: string;
      gateName: string;
      triggeringFlags: any[];
      explanation: string;
    } | null;
    documentType: string;
    metadata: {
      documentType: string;
      totalSentences: number;
      totalDetectorEvaluations: number;
      totalFlags: number;
      totalSuppressed: number;
      toleranceMismatches: number;
    };
  };
  checklist?: unknown[];
};

/**
 * Derive legacy response shape from calibrated boundary result only.
 * One-way projection — no truth invention.
 * No verdict derivation. No bucket derivation. No score derivation.
 * scoringResult is passed through only to populate the `calibrated` sub-object
 * the UI expects (headlineRisk, failGate, metadata).
 */
function projectLegacyFromCalibrated(
  calibrated: CalibratedBoundaryResult,
  lens: string,
  scoringResult: CalibrationScoringResult,
): LegacyEvaluateResponse {
  // Map active occurrences to legacy reasons (suppressed excluded for legacy compat)
  const reasons = calibrated.occurrences
    .filter(occ => !occ.suppressed)
    .map(occ => {
      const userLabel = getUserFacingName(occ.code as any);
      return {
        code: occ.code,
        severity: occ.finalSeverity ?? occ.severity,
        severity_raw: occ.penaltyContribution,
        why: occ.evidenceSpans.map(s => s.text).join('; ') || `${userLabel} detected`,
        evidence: occ.evidenceSpans.map(s => s.text),
        tags: [] as string[],
        // Legacy occurrences: preserve honest nulls for start/end
        occurrences: [{
          id: occ.id,
          start: occ.evidenceSpans[0]?.sentenceIndex ?? null,
          end: occ.evidenceSpans[0]?.sentenceIndex ?? null,
          text: occ.evidenceSpans[0]?.text || '',
        }],
        userLabel,
        sentenceIndex: occ.evidenceSpans[0]?.sentenceIndex ?? null,
        discourseRole: occ.metadata?.discourseRole as string ?? null,
        adjustedBy: occ.adjustedBy,
        penaltyContribution: occ.penaltyContribution,
      };
    });

  return {
    lens,
    verdict: calibrated.verdict.label,
    reasons,
    scores: {
      structural_integrity: calibrated.scores.structural,
      evidence_support: calibrated.scores.evidence,
      exposure_risk: 100 - calibrated.scores.exposure,
    },
    thresholds_triggered: calibrated.failGates?.triggered
      ? [calibrated.failGates.gateId!]
      : [],
    receipt: {
      run_id: calibrated.runId,
      engine_version: calibrated.engineVersion,
      timestamp_utc: calibrated.metadata.generatedAt,
      input_hash: calibrated.inputHash,
    },
    calibrated: {
      composite: calibrated.scores.composite,
      structural: calibrated.scores.structural,
      evidence: calibrated.scores.evidence,
      exposure: calibrated.scores.exposure,
      headlineRisk: scoringResult.headlineRisk,
      failGate: scoringResult.failGateTriggered,
      documentType: scoringResult.metadata.documentType,
      metadata: scoringResult.metadata,
    },
  };
}

type Body = {
  text?: string;
  lens?: "EXEC" | "COMPLIANCE" | "CONTRACT";
  documentName?: string;
  source?: string;
  documentType?: string;
  sourceModel?: string;
  // ── Document lineage fields (new) ──
  documentId?: string;       // If provided → new revision of existing document
  documentTitle?: string;    // For new documents (human-readable name)
  customerName?: string;     // Optional client/account tag
  matterId?: string;         // Optional matter/case reference
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Body;
    const text = typeof body?.text === "string" ? body.text : "";
    const lens = body?.lens === "COMPLIANCE" ? "COMPLIANCE" : "EXEC";
    const documentName = body?.documentName || null;

    // ── Normalize source, document_type, source_model ──
    const source = body?.source && VALID_SOURCES.includes(body.source)
      ? body.source
      : 'unknown';

    const documentType = body?.documentType && VALID_DOC_TYPES.includes(body.documentType)
      ? body.documentType
      : 'general_other';

    const sourceModel = body?.sourceModel?.trim() || null;

    // ── Document lineage inputs ──
    const existingDocumentId = body?.documentId?.trim() || null;
    const documentTitle = body?.documentTitle?.trim() || documentName || 'Untitled Document';
    const customerName = body?.customerName?.trim() || null;
    const matterId = body?.matterId?.trim() || null;

    // Guard: empty input
    if (!text.trim()) {
      return NextResponse.json(
        { ok: false, error: "EMPTY_INPUT" },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    // Guard: size limit
    if (text.length > 150_000) {
      return NextResponse.json(
        { ok: false, error: "INPUT_TOO_LARGE" },
        { status: 413, headers: CORS_HEADERS }
      );
    }

    // ── Step 1: Run calibrated pipeline (boundary-ready) ──
    const calibrationDocType = mapToCalibrationDocType(documentType);
    const pipelineResult = runCalibratedPipelineBoundary(text, {
      documentType: calibrationDocType,
    });

    // ── Step 2: Project calibrated boundary result ──
    const calibratedBoundaryResult = projectCalibratedResult(pipelineResult);

    // ── Step 3: Legacy projection (derived from calibrated boundary only) ──
    const legacyProjection = projectLegacyFromCalibrated(
      calibratedBoundaryResult,
      lens,
      pipelineResult.scoring,
    );

    // Generate checklist from legacy reasons (non-blocking)
    try {
      const checklist = generateChecklist(legacyProjection.reasons as any, documentType);
      legacyProjection.checklist = checklist;
    } catch (checklistErr) {
      console.error("[CHECKLIST_GEN_ERROR]", checklistErr instanceof Error ? checklistErr.message : checklistErr);
    }

    // Level One is intentionally local and stateless. The authoritative output
    // is returned directly; no account, API key, or database is required.
    const persistenceResult = { persisted: false, mode: "local-stateless" };

    // ── Step 4: Return response with authoritative calibrated object ──
    return NextResponse.json(
      {
        ok: true,
        calibrated: calibratedBoundaryResult,
        legacyProjection,
        persistence: persistenceResult,
        // Backward-compat top-level fields (mirrors from calibrated, not independent)
        result: legacyProjection,
        source,
        documentType,
        sourceModel,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: "SERVER_ERROR",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
