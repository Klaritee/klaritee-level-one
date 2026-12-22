import { RGInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeRG } from './normalizeRG';
import { classifyRGEvidence } from './classifyRGEvidence';
import { resolveRGTruth } from './resolveRGTruth';
import { explainRG } from './explainRG';
import { buildThresholdReadout } from '../shared';

export const computeRG = (i: RGInputs): VariableOutput => {
  const anchor = (i.readerSpecificAnchorPresence + i.situationalAnchorPresence + i.priorContextCarryoverPresence + i.openerRelevanceTimingScore) / 4;
  const penalties = (i.genericOpenerPenalty + i.roleOnlyTargetingPenalty + i.categoryOnlyTargetingPenalty + i.selfPositioningBeforeRelevancePenalty + i.lateRelevancePenalty) / 5;
  const score = normalizeRG((1 - anchor) * 0.55 + penalties * 0.45);
  const evidenceState = classifyRGEvidence(score);
  const truthState = resolveRGTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.HIGH_RELEVANCE_GAP] : [];
  if (i.categoryOnlyTargetingPenalty > 0.6) reasons.push(ILS_REASON_CODES.ROLE_CONTEXT_FLATTENED);
  if (i.genericOpenerPenalty > 0.6) reasons.push(ILS_REASON_CODES.OPENING_SPECIFICITY_WEAK);
  const subcomponentReadout: Record<string, number> = {
    readerSpecificAnchorPresence: i.readerSpecificAnchorPresence,
    situationalAnchorPresence: i.situationalAnchorPresence,
    priorContextCarryoverPresence: i.priorContextCarryoverPresence,
    openerRelevanceTimingScore: i.openerRelevanceTimingScore,
    genericOpenerPenalty: i.genericOpenerPenalty,
    roleOnlyTargetingPenalty: i.roleOnlyTargetingPenalty,
    categoryOnlyTargetingPenalty: i.categoryOnlyTargetingPenalty,
    selfPositioningBeforeRelevancePenalty: i.selfPositioningBeforeRelevancePenalty,
    lateRelevancePenalty: i.lateRelevancePenalty,
  };
  const intermediates: Record<string, number> = { anchor, penalties, preNormalize: (1 - anchor) * 0.55 + penalties * 0.45 };
  return { score, evidenceState, truthState, reasons, explanation: explainRG(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
