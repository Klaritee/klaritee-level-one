import { ESG_REASON_CODES, type EsgReasonCode } from '../core/reasonCodes';
import type { EsgVariableOutput } from '../contracts/outputs';

export function buildDoctrineReasonCodes(variables: Record<string, EsgVariableOutput>): EsgReasonCode[] {
  const codes = new Set<EsgReasonCode>();

  Object.values(variables).forEach((variable) => {
    variable.reasonCodes.forEach((code) => codes.add(code as EsgReasonCode));
  });

  if (variables.EP?.score >= 0.70) codes.add(ESG_REASON_CODES.ESG_HIGH_PRECISION);
  if (variables.SF?.score >= 0.65) codes.add(ESG_REASON_CODES.ESG_SITUATIONAL_MATCH);
  if (variables.SF?.score <= 0.40) codes.add(ESG_REASON_CODES.ESG_SITUATIONAL_MISMATCH);
  if (variables.NST?.score <= 0.40) codes.add(ESG_REASON_CODES.ESG_SYNTHETIC_TONE);
  if (variables.RMA?.score <= 0.40) codes.add(ESG_REASON_CODES.ESG_READER_MISALIGNMENT);
  if (variables.EI?.score >= 0.45) codes.add(ESG_REASON_CODES.ESG_EMOTIONAL_INFLATION);
  if (variables.GE?.score >= 0.50) codes.add(ESG_REASON_CODES.ESG_GENERIC_LANGUAGE);

  if (variables.RMA?.score >= 0.30 && variables.RMA?.score <= 0.50 && variables.SF?.score <= 0.45) codes.add(ESG_REASON_CODES.ESG_ACKNOWLEDGMENT_USED_AS_BRIDGE);
  if (variables.EM?.score <= 0.15) codes.add(ESG_REASON_CODES.ESG_PERSONA_SPLIT);
  if (variables.EM?.score <= 0.20 && variables.NST?.score <= 0.45) codes.add(ESG_REASON_CODES.ESG_REGISTER_COLLAPSE);
  if (variables.RMA?.score <= 0.35 && variables.NST?.score <= 0.40) codes.add(ESG_REASON_CODES.ESG_REGISTER_ASSUMES_INCOMPETENCE);
  return [...codes];
}
