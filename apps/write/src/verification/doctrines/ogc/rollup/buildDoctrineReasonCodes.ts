import { OGC_REASON_CODES, type OgcReasonCode } from '../core/reasonCodes';
import type { OgcVariableOutput } from '../contracts/outputs';
export function buildDoctrineReasonCodes(variables: Record<string, OgcVariableOutput>): OgcReasonCode[] {
  const codes = new Set<OgcReasonCode>();
  Object.values(variables).forEach((variable) => { variable.reasonCodes.forEach((code) => codes.add(code as OgcReasonCode)); });
  if (variables.OV?.score >= 0.65) codes.add(OGC_REASON_CODES.OGC_OUTCOME_VISIBLE);
  if (variables.OV?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_OUTCOME_MISSING);
  if (variables.TR?.score >= 0.55) codes.add(OGC_REASON_CODES.OGC_TIMING_PRESENT);
  if (variables.TR?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_TIMING_WEAK);
  if (variables.DE?.score >= 0.60 || variables.PS?.score >= 0.60) codes.add(OGC_REASON_CODES.OGC_LOW_FRICTION_ACTION);
  if (variables.DE?.score <= 0.40 || variables.PS?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_HIGH_FRICTION_ACTION);
  if (variables.CF?.score >= 0.50) codes.add(OGC_REASON_CODES.OGC_CONSEQUENCE_PRESENT);
  if (variables.CF?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_CONSEQUENCE_ABSENT);
  if (variables.AM?.score <= 0.40 && variables.AP?.score <= 0.45) codes.add(OGC_REASON_CODES.OGC_OPTIONAL_ACTION);
  if (variables.DE?.score <= 0.35) codes.add(OGC_REASON_CODES.OGC_DECISION_EASE_COLLAPSED);
  if (variables.AM?.score >= 0.30 && variables.AM?.score <= 0.50 && variables.CF?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_MOMENTUM_CLAIMED_NOT_EARNED);
  if (variables.OV?.score <= 0.35) codes.add(OGC_REASON_CODES.OGC_OUTCOME_WITHHELD);
  if (variables.DE?.score <= 0.35 && variables.PS?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_DECISION_PATH_VAGUE);
  if (variables.OV?.score >= 0.30 && variables.AM?.score <= 0.30) codes.add(OGC_REASON_CODES.OGC_OUTCOME_PREMATURE);
  if (variables.PS?.score <= 0.40 && variables.DE?.score >= 0.30) codes.add(OGC_REASON_CODES.OGC_PATH_OBSCURED_BY_CLOSE);
  if (variables.DE?.score <= 0.40 && variables.PS?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_DECISION_FRAGMENTED);
  if (variables.OF?.score <= 0.40) codes.add(OGC_REASON_CODES.OGC_BORROWED_OUTCOME_NOT_READER_FIT);
  return [...codes];
}
