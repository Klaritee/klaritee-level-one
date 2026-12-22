import { VTFInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeVTF } from './normalizeVTF';
import { classifyVTFEvidence } from './classifyVTFEvidence';
import { resolveVTFTruth } from './resolveVTFTruth';
import { explainVTF } from './explainVTF';
import { buildThresholdReadout } from '../shared';

export const computeVTF = (i: VTFInputs): VariableOutput => {
  const translation = (i.featureToOutcomeTranslationPresence + i.proofToReaderFitTranslationPresence + i.outcomeVisibility) / 3;
  const penalties = (i.sellerSideOnlyPenalty + i.borrowedMetricPenalty + i.valueShellPenalty + i.structuralGhostPenalty + i.whatItIsVsWhatItDoesImbalance) / 5;
  const score = normalizeVTF((1 - translation) * 0.52 + penalties * 0.48);
  const evidenceState = classifyVTFEvidence(score);
  const truthState = resolveVTFTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.VALUE_NOT_TRANSLATED] : [];
  if (i.borrowedMetricPenalty > 0.6) reasons.push(ILS_REASON_CODES.BORROWED_METRIC_NOT_TRANSLATED);
  if (i.structuralGhostPenalty > 0.6) reasons.push(ILS_REASON_CODES.STRUCTURAL_GHOST);
  const subcomponentReadout: Record<string, number> = {
    featureToOutcomeTranslationPresence: i.featureToOutcomeTranslationPresence,
    proofToReaderFitTranslationPresence: i.proofToReaderFitTranslationPresence,
    outcomeVisibility: i.outcomeVisibility,
    sellerSideOnlyPenalty: i.sellerSideOnlyPenalty,
    borrowedMetricPenalty: i.borrowedMetricPenalty,
    valueShellPenalty: i.valueShellPenalty,
    structuralGhostPenalty: i.structuralGhostPenalty,
    whatItIsVsWhatItDoesImbalance: i.whatItIsVsWhatItDoesImbalance,
  };
  const intermediates: Record<string, number> = { translation, penalties, preNormalize: (1 - translation) * 0.52 + penalties * 0.48 };
  return { score, evidenceState, truthState, reasons, explanation: explainVTF(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
