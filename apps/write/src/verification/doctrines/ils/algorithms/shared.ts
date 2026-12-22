import { EvidenceState } from '../contracts/evidenceContracts';
import { TruthState } from '../contracts/truthContracts';
import { ILS_THRESHOLDS } from '../contracts/thresholds';
import { ThresholdRow } from '../contracts/outputs';

export interface EvidenceClassificationResult {
  state: EvidenceState;
  thresholdRows: ThresholdRow[];
}

export interface TruthResolutionResult {
  state: TruthState;
  thresholdRows: ThresholdRow[];
}

export const classifyEvidenceByScore = (score: number): EvidenceState => {
  if (score >= ILS_THRESHOLDS.evidence.severe) return 'CONFLICTING';
  if (score >= ILS_THRESHOLDS.evidence.weak) return 'FRAGMENTED';
  if (score > ILS_THRESHOLDS.evidence.strong) return 'MISALIGNED';
  return 'PRESENT';
};

export const classifyEvidenceWithThresholds = (score: number): EvidenceClassificationResult => {
  const state = classifyEvidenceByScore(score);
  const thresholdRows: ThresholdRow[] = [
    { key: 'evidence.strong', crossed: score > ILS_THRESHOLDS.evidence.strong, value: score, threshold: ILS_THRESHOLDS.evidence.strong },
    { key: 'evidence.weak', crossed: score >= ILS_THRESHOLDS.evidence.weak, value: score, threshold: ILS_THRESHOLDS.evidence.weak },
    { key: 'evidence.severe', crossed: score >= ILS_THRESHOLDS.evidence.severe, value: score, threshold: ILS_THRESHOLDS.evidence.severe },
  ];
  return { state, thresholdRows };
};

export const resolveTruthByScore = (score: number): TruthState => {
  if (score >= ILS_THRESHOLDS.truth.blockedMin) return 'BLOCKED';
  if (score <= ILS_THRESHOLDS.truth.trueMax) return 'TRUE';
  return 'FALSE';
};

export const resolveTruthWithThresholds = (score: number): TruthResolutionResult => {
  const state = resolveTruthByScore(score);
  const thresholdRows: ThresholdRow[] = [
    { key: 'truth.trueMax', crossed: score <= ILS_THRESHOLDS.truth.trueMax, value: score, threshold: ILS_THRESHOLDS.truth.trueMax },
    { key: 'truth.blockedMin', crossed: score >= ILS_THRESHOLDS.truth.blockedMin, value: score, threshold: ILS_THRESHOLDS.truth.blockedMin },
  ];
  return { state, thresholdRows };
};

export const buildThresholdReadout = (score: number): ThresholdRow[] => [
  { key: 'evidence.strong', crossed: score > ILS_THRESHOLDS.evidence.strong, value: score, threshold: ILS_THRESHOLDS.evidence.strong },
  { key: 'evidence.weak', crossed: score >= ILS_THRESHOLDS.evidence.weak, value: score, threshold: ILS_THRESHOLDS.evidence.weak },
  { key: 'evidence.severe', crossed: score >= ILS_THRESHOLDS.evidence.severe, value: score, threshold: ILS_THRESHOLDS.evidence.severe },
  { key: 'truth.trueMax', crossed: score <= ILS_THRESHOLDS.truth.trueMax, value: score, threshold: ILS_THRESHOLDS.truth.trueMax },
  { key: 'truth.blockedMin', crossed: score >= ILS_THRESHOLDS.truth.blockedMin, value: score, threshold: ILS_THRESHOLDS.truth.blockedMin },
];
