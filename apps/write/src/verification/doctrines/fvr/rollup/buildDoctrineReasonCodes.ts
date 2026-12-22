import { FVR_REASON_CODES, type FvrReasonCode } from '../core/reasonCodes';
import type { FvrVariableOutput } from '../contracts/outputs';

export function buildDoctrineReasonCodes(variables: Record<string, FvrVariableOutput>, fvr: number): FvrReasonCode[] {
  const codes = new Set<FvrReasonCode>();
  Object.values(variables).forEach((variable) => { variable.reasonCodes.forEach((code) => codes.add(code as FvrReasonCode)); });
  if (variables.TF?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_HIGH_TIME_FRICTION);
  if (variables.CF?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_HIGH_COGNITIVE_FRICTION);
  if (variables.EF?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_HIGH_EXECUTION_FRICTION);
  if (variables.RF?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_HIGH_RELATIONAL_RISK);
  if (variables.DF?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_HIGH_DECISION_FRICTION);
  if (variables.IV?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_STRONG_INFORMATIONAL_VALUE);
  if (variables.RV?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_STRONG_RELEVANCE_VALUE);
  if (variables.OV?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_STRONG_OUTCOME_VALUE);
  if (variables.UV?.score >= 0.65) codes.add(FVR_REASON_CODES.FVR_STRONG_UNCERTAINTY_REDUCTION);
  if (fvr < 0.50) { codes.add(FVR_REASON_CODES.FVR_HIGH_EFFICIENCY); codes.add(FVR_REASON_CODES.FVR_VALUE_EXCEEDS_EFFORT); }
  else if (fvr > 1.50) { codes.add(FVR_REASON_CODES.FVR_REJECTION_LIKELY); codes.add(FVR_REASON_CODES.FVR_FRICTION_DOMINANT); }
  else if (fvr > 1.00) { codes.add(FVR_REASON_CODES.FVR_INEFFICIENT); }
  if (variables.RV?.score <= 0.30) codes.add(FVR_REASON_CODES.FVR_RELEVANCE_VALUE_NOT_ESTABLISHED);
  if (variables.EF?.score >= 0.50 && variables.DF?.score >= 0.40) codes.add(FVR_REASON_CODES.FVR_EXECUTION_COMPLEXITY_MULTIPLIED);
  return [...codes];
}
