import { ILSReasonCode, ILS_REASON_CODES } from '../core/reasonCodes';
import { ILSAlgorithmOutput } from '../contracts/outputs';

export const buildDoctrineReasonCodes = (output: ILSAlgorithmOutput, ilsFinal:number): ILSReasonCode[] => {
  const reasons = new Set<ILSReasonCode>();
  for (const value of Object.values(output)) {
    for (const reason of value.reasons) reasons.add(reason);
  }
  if (ilsFinal >= 0.6) reasons.add(ILS_REASON_CODES.INTERPRETIVE_BURDEN_ELEVATED);
  if (ilsFinal >= 0.85) reasons.add(ILS_REASON_CODES.INTERPRETIVE_BURDEN_SEVERE);
  if (output.aa.score >= 0.8 && output.vtf.score >= 0.8) reasons.add(ILS_REASON_CODES.NON_CLAIMABLE);
  if (output.rg.evidenceState === 'CONFLICTING' || output.co.evidenceState === 'CONFLICTING') reasons.add(ILS_REASON_CODES.INSUFFICIENT_SCOPE);
  if (output.rg.score >= 0.40 && output.rg.score <= 0.55) reasons.add(ILS_REASON_CODES.RELEVANCE_GAP);
  if (output.co.score >= 0.35 && output.co.score <= 0.50) reasons.add(ILS_REASON_CODES.CONTEXT_OMISSION);
  if (output.rg.score >= 0.55 && output.rg.evidenceState !== 'PRESENT') reasons.add(ILS_REASON_CODES.MAX_RELEVANCE_GAP);
  if (output.vtf.score >= 0.50 && output.vtf.score <= 0.65) reasons.add(ILS_REASON_CODES.EMPTY_VALUE_SHELL);
  if (output.co.score >= 0.30 && output.co.score <= 0.45 && output.rg.score >= 0.40) reasons.add(ILS_REASON_CODES.CONTEXT_STILL_MISSING);
  if (output.vtf.score >= 0.50 && output.vtf.score <= 0.65 && output.sd.score >= 0.40) reasons.add(ILS_REASON_CODES.SOCIAL_PROOF_AS_VALUE_SUBSTITUTE);
  return [...reasons];
};
