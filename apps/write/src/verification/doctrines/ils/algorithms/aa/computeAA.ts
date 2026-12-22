import { AAInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeAA } from './normalizeAA';
import { classifyAAEvidence } from './classifyAAEvidence';
import { resolveAATruth } from './resolveAATruth';
import { explainAA } from './explainAA';
import { buildThresholdReadout } from '../shared';

export const computeAA = (i: AAInputs): VariableOutput => {
  const clarity = (i.explicitActionVerbPresence + i.ctaSpecificity + i.ctaUsability) / 3;
  const penalties = (i.vagueAskPenalty + i.multiAskPenalty + i.conflictingAskPenalty + i.latentAskPenalty + i.optionalityTheaterPenalty + i.orphanedAskPenalty) / 6;
  const score = normalizeAA((1 - clarity) * 0.5 + penalties * 0.5);
  const evidenceState = classifyAAEvidence(score);
  const truthState = resolveAATruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.AMBIGUOUS_ASK] : [];
  const subcomponentReadout: Record<string, number> = {
    explicitActionVerbPresence: i.explicitActionVerbPresence,
    ctaSpecificity: i.ctaSpecificity,
    ctaUsability: i.ctaUsability,
    vagueAskPenalty: i.vagueAskPenalty,
    multiAskPenalty: i.multiAskPenalty,
    conflictingAskPenalty: i.conflictingAskPenalty,
    latentAskPenalty: i.latentAskPenalty,
    optionalityTheaterPenalty: i.optionalityTheaterPenalty,
    orphanedAskPenalty: i.orphanedAskPenalty,
  };
  const intermediates: Record<string, number> = { clarity, penalties, preNormalize: (1 - clarity) * 0.5 + penalties * 0.5 };
  return { score, evidenceState, truthState, reasons, explanation: explainAA(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
