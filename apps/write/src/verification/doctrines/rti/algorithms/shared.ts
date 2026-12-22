/**
 * RTI shared evidence/truth classification.
 *
 * RTI positive-facing variables (VBA, RR, AP, LFM, AR, OF, PV):
 *   Higher score = stronger reciprocity signal.
 *   Evidence classification is INVERTED relative to ILS: low scores indicate
 *   absence/fragmentation because the positive signal is weak.
 *
 * RTI risk-facing variables (AD, EP, RMI, RD):
 *   Higher score = greater risk/debt.
 *   Evidence classification follows ILS pattern directly: high scores = CONFLICTING.
 */

import { EvidenceState } from '../contracts/evidenceContracts';
import { TruthState } from '../contracts/truthContracts';
import { RTI_THRESHOLDS } from '../contracts/thresholds';
import { ThresholdRow } from '../contracts/outputs';

/**
 * Evidence classification for POSITIVE-FACING variables.
 * Score represents strength of positive signal (0 = absent, 1 = fully present).
 * Low score → evidence is weak/absent. High score → evidence is PRESENT.
 */
export const classifyPositiveEvidence = (score: number): EvidenceState => {
  if (score >= (1 - RTI_THRESHOLDS.evidence.strong)) return 'PRESENT';
  if (score >= (1 - RTI_THRESHOLDS.evidence.weak)) return 'MISALIGNED';
  if (score >= (1 - RTI_THRESHOLDS.evidence.severe)) return 'FRAGMENTED';
  return 'ABSENT_EXPECTED';
};

/**
 * Evidence classification for RISK-FACING variables.
 * Score represents risk magnitude (0 = no risk, 1 = extreme risk).
 * High score → evidence of risk is PRESENT (bad). Low score → risk ABSENT.
 */
export const classifyRiskEvidence = (score: number): EvidenceState => {
  if (score >= RTI_THRESHOLDS.evidence.severe) return 'CONFLICTING';
  if (score >= RTI_THRESHOLDS.evidence.weak) return 'FRAGMENTED';
  if (score > RTI_THRESHOLDS.evidence.strong) return 'MISALIGNED';
  return 'PRESENT';
};

/**
 * Truth resolution for POSITIVE-FACING variables.
 * High positive score → TRUE (signal is healthy).
 * Low positive score → FALSE or BLOCKED.
 */
export const resolvePositiveTruth = (score: number): TruthState => {
  if (score <= (1 - RTI_THRESHOLDS.truth.blockedMin)) return 'BLOCKED';
  if (score >= (1 - RTI_THRESHOLDS.truth.trueMax)) return 'TRUE';
  return 'FALSE';
};

/**
 * Truth resolution for RISK-FACING variables.
 * Low risk score → TRUE (risk is acceptably low).
 * High risk score → FALSE or BLOCKED.
 */
export const resolveRiskTruth = (score: number): TruthState => {
  if (score >= RTI_THRESHOLDS.truth.blockedMin) return 'BLOCKED';
  if (score <= RTI_THRESHOLDS.truth.trueMax) return 'TRUE';
  return 'FALSE';
};

export const buildThresholdReadout = (score: number, polarity: 'positive' | 'risk'): ThresholdRow[] => {
  if (polarity === 'positive') {
    return [
      { key: 'evidence.present', crossed: score >= (1 - RTI_THRESHOLDS.evidence.strong), value: score, threshold: 1 - RTI_THRESHOLDS.evidence.strong },
      { key: 'evidence.misaligned', crossed: score >= (1 - RTI_THRESHOLDS.evidence.weak) && score < (1 - RTI_THRESHOLDS.evidence.strong), value: score, threshold: 1 - RTI_THRESHOLDS.evidence.weak },
      { key: 'evidence.fragmented', crossed: score >= (1 - RTI_THRESHOLDS.evidence.severe) && score < (1 - RTI_THRESHOLDS.evidence.weak), value: score, threshold: 1 - RTI_THRESHOLDS.evidence.severe },
      { key: 'evidence.absent', crossed: score < (1 - RTI_THRESHOLDS.evidence.severe), value: score, threshold: 1 - RTI_THRESHOLDS.evidence.severe },
      { key: 'truth.true', crossed: score >= (1 - RTI_THRESHOLDS.truth.trueMax), value: score, threshold: 1 - RTI_THRESHOLDS.truth.trueMax },
      { key: 'truth.blocked', crossed: score <= (1 - RTI_THRESHOLDS.truth.blockedMin), value: score, threshold: 1 - RTI_THRESHOLDS.truth.blockedMin },
    ];
  }
  return [
    { key: 'evidence.strong', crossed: score > RTI_THRESHOLDS.evidence.strong, value: score, threshold: RTI_THRESHOLDS.evidence.strong },
    { key: 'evidence.weak', crossed: score >= RTI_THRESHOLDS.evidence.weak, value: score, threshold: RTI_THRESHOLDS.evidence.weak },
    { key: 'evidence.severe', crossed: score >= RTI_THRESHOLDS.evidence.severe, value: score, threshold: RTI_THRESHOLDS.evidence.severe },
    { key: 'truth.trueMax', crossed: score <= RTI_THRESHOLDS.truth.trueMax, value: score, threshold: RTI_THRESHOLDS.truth.trueMax },
    { key: 'truth.blockedMin', crossed: score >= RTI_THRESHOLDS.truth.blockedMin, value: score, threshold: RTI_THRESHOLDS.truth.blockedMin },
  ];
};
