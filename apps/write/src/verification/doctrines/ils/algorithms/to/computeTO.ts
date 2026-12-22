import { TOInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeTO } from './normalizeTO';
import { classifyTOEvidence } from './classifyTOEvidence';
import { resolveTOTruth } from './resolveTOTruth';
import { explainTO } from './explainTO';
import { buildThresholdReadout } from '../shared';

export const computeTO = (i: TOInputs): VariableOutput => {
  const timing = (i.timingMarkerPresence + i.whyNowRationalePresence + i.presentTenseRelevancePresence + i.urgencyLegitimacy) / 4;
  const penalties = (i.vagueUrgencyPenalty + i.falseUrgencyPenalty + i.temporalDisplacementPenalty) / 3;
  const score = normalizeTO((1 - timing) * 0.55 + penalties * 0.45);
  const evidenceState = classifyTOEvidence(score);
  const truthState = resolveTOTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.NO_TIMING_SIGNAL] : [];
  if (i.temporalDisplacementPenalty > 0.6) reasons.push(ILS_REASON_CODES.TEMPORAL_CONTEXT_DISPLACED);
  const subcomponentReadout: Record<string, number> = {
    timingMarkerPresence: i.timingMarkerPresence,
    whyNowRationalePresence: i.whyNowRationalePresence,
    presentTenseRelevancePresence: i.presentTenseRelevancePresence,
    urgencyLegitimacy: i.urgencyLegitimacy,
    vagueUrgencyPenalty: i.vagueUrgencyPenalty,
    falseUrgencyPenalty: i.falseUrgencyPenalty,
    temporalDisplacementPenalty: i.temporalDisplacementPenalty,
  };
  const intermediates: Record<string, number> = { timing, penalties, preNormalize: (1 - timing) * 0.55 + penalties * 0.45 };
  return { score, evidenceState, truthState, reasons, explanation: explainTO(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
