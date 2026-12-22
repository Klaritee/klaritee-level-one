import { CRInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeCR } from './normalizeCR';
import { classifyCREvidence } from './classifyCREvidence';
import { resolveCRTruth } from './resolveCRTruth';
import { explainCR } from './explainCR';
import { buildThresholdReadout } from '../shared';

export const computeCR = (i: CRInputs): VariableOutput => {
  const reset = (i.openerRestartSignal + i.failureToContinueKnownContext + i.genericReentryPattern + i.restartBeforeCarryoverPenalty) / 4;
  const score = normalizeCR(reset);
  const evidenceState = classifyCREvidence(score);
  const truthState = resolveCRTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.CONTEXT_RESET] : [];
  const subcomponentReadout: Record<string, number> = {
    openerRestartSignal: i.openerRestartSignal,
    failureToContinueKnownContext: i.failureToContinueKnownContext,
    genericReentryPattern: i.genericReentryPattern,
    restartBeforeCarryoverPenalty: i.restartBeforeCarryoverPenalty,
  };
  const intermediates: Record<string, number> = { reset, preNormalize: reset };
  return { score, evidenceState, truthState, reasons, explanation: explainCR(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
