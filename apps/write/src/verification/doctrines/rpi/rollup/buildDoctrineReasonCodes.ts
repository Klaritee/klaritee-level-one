import { RPI_REASON_CODES, type RpiReasonCode } from '../core/reasonCodes';
import type { RpiVariableOutput } from '../contracts/outputs';

export function buildDoctrineReasonCodes(variables: Record<string, RpiVariableOutput>): RpiReasonCode[] {
  const codes = new Set<RpiReasonCode>();
  Object.values(variables).forEach((variable) => { variable.reasonCodes.forEach((code) => codes.add(code as RpiReasonCode)); });
  if (variables.RA?.score >= 0.65) codes.add(RPI_REASON_CODES.RPI_ROLE_ALIGNED);
  if (variables.RA?.score <= 0.40 || variables.MI?.score >= 0.40) codes.add(RPI_REASON_CODES.RPI_ROLE_MISIDENTIFIED);
  if (variables.CA?.score >= 0.60) codes.add(RPI_REASON_CODES.RPI_CONTEXT_ALIGNED);
  if (variables.CA?.score <= 0.40 || variables.FL?.score >= 0.45) codes.add(RPI_REASON_CODES.RPI_CONTEXT_FLATTENED);
  if (variables.NP?.score <= 0.40) codes.add(RPI_REASON_CODES.RPI_CONDESCENSION_DETECTED);
  if (variables.NP?.score <= 0.45 && variables.PR?.score <= 0.55) codes.add(RPI_REASON_CODES.RPI_OVEREXPLAINING);
  if (variables.TS?.score <= 0.40) codes.add(RPI_REASON_CODES.RPI_TARGET_LANGUAGE_PRESENT);
  if (variables.SF?.score >= 0.45) codes.add(RPI_REASON_CODES.RPI_SELF_FOCUS_DOMINANT);
  if (variables.PR?.score <= 0.35 && variables.NP?.score <= 0.45) codes.add(RPI_REASON_CODES.RPI_AUTHORITY_INVERSION);
  if (variables.PR?.score <= 0.40 && variables.TS?.score <= 0.45) codes.add(RPI_REASON_CODES.RPI_AGENCY_VIOLATION);
  if (variables.MI?.score >= 0.30 && variables.CA?.score <= 0.40) codes.add(RPI_REASON_CODES.RPI_KNOWLEDGE_CLAIM_FRAUD);
  if (variables.CA?.score <= 0.35) codes.add(RPI_REASON_CODES.RPI_CONTEXT_ALIGNMENT_BREAK);
  if (variables.PR?.score <= 0.35 && variables.SF?.score >= 0.30) codes.add(RPI_REASON_CODES.RPI_VULNERABILITY_USED_AS_LEVERAGE);
  if (variables.FL?.score >= 0.30 && variables.TS?.score <= 0.45) codes.add(RPI_REASON_CODES.RPI_READER_REDUCED_TO_SEGMENT);
  if (variables.FL?.score >= 0.30 && variables.RA?.score <= 0.40) codes.add(RPI_REASON_CODES.RPI_READER_REDUCED_TO_STAGE_BAND);
  if (variables.MI?.score >= 0.25) codes.add(RPI_REASON_CODES.RPI_MISIDENTIFICATION_INDEX_ELEVATED);
  return [...codes];
}
