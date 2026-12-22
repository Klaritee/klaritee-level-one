/**
 * Deterministic severity tier computation for finding-family attributions.
 *
 * Rules applied in order (first match wins):
 *  1. truthState === "BLOCKED"                              → "HARD"
 *  2. truthState === "FALSE" && evidenceState === "ABSENT_EXPECTED"
 *                                                           → "HARD"
 *  3. truthState === "FALSE" && evidenceState === "MISALIGNED"
 *                              && variableScore >= 0.60     → "HARD"
 *  4. truthState === "FALSE" && evidenceState === "MISALIGNED"
 *                              && variableScore >= 0.30     → "MEDIUM"
 *  5. truthState === "FALSE" && evidenceState === "FRAGMENTED"
 *                                                           → "MEDIUM"
 *  6. truthState === "FALSE" && evidenceState === "PRESENT" → "SOFT"
 *  7. truthState === "TRUE"  && evidenceState === "MISALIGNED"
 *                                                           → "SOFT"
 *  8. truthState === "TRUE"  && evidenceState === "FRAGMENTED"
 *                                                           → "SOFT"
 *  9. default                                               → "SOFT"
 *
 * FVR banding: FVR_INEFFICIENT exposes a ratio (e.g. 1.32). For HARD_TO_SAY_YES
 * coming from FVR_INEFFICIENT, callers must normalize the ratio before calling
 * this function using the following clamp:
 *   bandedScore = Math.min(1, Math.max(0, (ratio - 1) * 2))
 * The clamp is exported as bandFVRRatio so the rule is reproducible by auditors.
 */
import type { FindingFamily } from '../../../narrative/findings/findingFamilyRegistry';

export type SeverityTier = 'SOFT' | 'MEDIUM' | 'HARD';

// Match the union used across the codebase (LegalEvidenceState) but constrain
// usage here to the seven canonical values referenced by the severity rules.
export type EvidenceState =
  | 'PRESENT'
  | 'ABSENT_EXPECTED'
  | 'ABSENT_ACCEPTABLE'
  | 'MISALIGNED'
  | 'SUPPRESSED'
  | 'FRAGMENTED'
  | 'CONFLICTING'
  | 'INSUFFICIENT_SCOPE';

export type DoctrineTruthState = 'TRUE' | 'FALSE' | 'BLOCKED';

export function bandFVRRatio(ratio: number): number {
  return Math.min(1, Math.max(0, (ratio - 1) * 2));
}

export function computeSeverityTier(params: {
  variableScore: number;
  evidenceState: EvidenceState;
  truthState: DoctrineTruthState;
  findingFamily: FindingFamily;
}): SeverityTier {
  const { variableScore, evidenceState, truthState } = params;

  if (truthState === 'BLOCKED') return 'HARD';

  if (truthState === 'FALSE') {
    if (evidenceState === 'ABSENT_EXPECTED') return 'HARD';
    if (evidenceState === 'MISALIGNED') {
      if (variableScore >= 0.60) return 'HARD';
      if (variableScore >= 0.30) return 'MEDIUM';
      return 'SOFT';
    }
    if (evidenceState === 'FRAGMENTED') return 'MEDIUM';
    if (evidenceState === 'PRESENT') return 'SOFT';
  }

  if (truthState === 'TRUE') {
    if (evidenceState === 'MISALIGNED') return 'SOFT';
    if (evidenceState === 'FRAGMENTED') return 'SOFT';
  }

  return 'SOFT';
}
