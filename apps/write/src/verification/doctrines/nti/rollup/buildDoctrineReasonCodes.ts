import { NTI_REASON_CODES, type NtiReasonCode } from '../core/reasonCodes';
import type { NtiVariableOutput } from '../contracts/outputs';

export function buildDoctrineReasonCodes(variables: Record<string, NtiVariableOutput>): NtiReasonCode[] {
  const codes = new Set<NtiReasonCode>();
  Object.values(variables).forEach((variable) => { variable.reasonCodes.forEach((code) => codes.add(code as NtiReasonCode)); });
  if (variables.TP?.score <= 0.20) codes.add(NTI_REASON_CODES.NTI_NO_TENSION);
  if (variables.TP?.score >= 0.60) codes.add(NTI_REASON_CODES.NTI_TENSION_PRESENT);
  if (variables.TR?.score >= 0.60) codes.add(NTI_REASON_CODES.NTI_TENSION_RELEVANT);
  if (variables.TF?.score >= 0.45 || variables.TM?.score <= 0.40) codes.add(NTI_REASON_CODES.NTI_TENSION_FRAGMENTED);
  if (variables.RS?.score <= 0.40) codes.add(NTI_REASON_CODES.NTI_TENSION_UNRESOLVED);
  if (variables.FT?.score >= 0.45) codes.add(NTI_REASON_CODES.NTI_FALSE_URGENCY);
  if (variables.TD?.score <= 0.40) codes.add(NTI_REASON_CODES.NTI_DIRECTION_WEAK);
  if (variables.RS?.score >= 0.50) codes.add(NTI_REASON_CODES.NTI_RESOLUTION_PRESENT);
  if (variables.TP?.score <= 0.30 && variables.TP?.score >= 0.10) codes.add(NTI_REASON_CODES.NTI_NO_REAL_TENSION);
  if (variables.TM?.score <= 0.35 && variables.TD?.score <= 0.40) codes.add(NTI_REASON_CODES.NTI_SEQUENCE_INVERSION);
  if (variables.RS?.score <= 0.35 && variables.RS?.score >= 0.15) codes.add(NTI_REASON_CODES.NTI_RESOLUTION_FRAUD);
  if (variables.FT?.score >= 0.30 && variables.FT?.score <= 0.50 && variables.TS?.score >= 0.25) codes.add(NTI_REASON_CODES.NTI_PRESSURE_MASKED_AS_CARE);
  if (variables.FT?.score >= 0.25 && variables.TD?.score <= 0.45) codes.add(NTI_REASON_CODES.NTI_FALSE_CONSTRAINT);
  if (variables.FT?.score >= 0.20 && variables.RS?.score <= 0.40) codes.add(NTI_REASON_CODES.NTI_FALSE_CONSEQUENCE);
  if (variables.TD?.score >= 0.25 && variables.TD?.score <= 0.45 && variables.TM?.score <= 0.35) codes.add(NTI_REASON_CODES.NTI_DIRECTION_BUILT_ON_UNVERIFIED_FOUNDATION);
  if (variables.RS?.score >= 0.20 && variables.RS?.score <= 0.40 && variables.TD?.score <= 0.40) codes.add(NTI_REASON_CODES.NTI_RESOLUTION_PRECEDES_ACTION);
  return [...codes];
}
