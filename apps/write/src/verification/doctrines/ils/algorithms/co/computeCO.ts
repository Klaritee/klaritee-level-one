import { COInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeCO } from './normalizeCO';
import { classifyCOEvidence } from './classifyCOEvidence';
import { resolveCOTruth } from './resolveCOTruth';
import { explainCO } from './explainCO';
import { buildThresholdReadout } from '../shared';

export const computeCO = (i: COInputs): VariableOutput => {
  const framing = (i.whyMessageExistsPresence + i.situationalBridgePresence + i.followUpCarryoverPresence + i.compressedContextQuality) / 4;
  const penalties = (i.contextDisplacementPenalty + i.missingPriorEventLinkPenalty) / 2;
  const score = normalizeCO((1 - framing) * 0.6 + penalties * 0.4);
  const evidenceState = classifyCOEvidence(score);
  const truthState = resolveCOTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.CONTEXT_MISSING] : [];
  if (i.contextDisplacementPenalty > 0.7) reasons.push(ILS_REASON_CODES.TEMPORAL_CONTEXT_DISPLACED);
  const subcomponentReadout: Record<string, number> = {
    whyMessageExistsPresence: i.whyMessageExistsPresence,
    situationalBridgePresence: i.situationalBridgePresence,
    followUpCarryoverPresence: i.followUpCarryoverPresence,
    compressedContextQuality: i.compressedContextQuality,
    contextDisplacementPenalty: i.contextDisplacementPenalty,
    missingPriorEventLinkPenalty: i.missingPriorEventLinkPenalty,
  };
  const intermediates: Record<string, number> = { framing, penalties, preNormalize: (1 - framing) * 0.6 + penalties * 0.4 };
  return { score, evidenceState, truthState, reasons, explanation: explainCO(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
