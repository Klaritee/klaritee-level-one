import { CTS_REASON_CODES, type CtsReasonCode } from '../core/reasonCodes';
import type { CtsVariableOutput } from '../contracts/outputs';

export function buildDoctrineReasonCodes(variables: Record<string, CtsVariableOutput>): CtsReasonCode[] {
  const codes = new Set<CtsReasonCode>();

  Object.values(variables).forEach((variable) => {
    variable.reasonCodes.forEach((code) => codes.add(code as CtsReasonCode));
  });

  if (variables.CC?.score <= 0.40) codes.add(CTS_REASON_CODES.CTS_CONTEXT_CARRYOVER_WEAK);
  if (variables.RM?.score <= 0.40) codes.add(CTS_REASON_CODES.CTS_RELATIONAL_MEMORY_WEAK);
  if (variables.DTC?.score <= 0.40) codes.add(CTS_REASON_CODES.CTS_DECISION_THREAD_DROPPED);
  if (variables.TC?.score <= 0.40) codes.add(CTS_REASON_CODES.CTS_TEMPORAL_CONTINUITY_WEAK);
  if (variables.CR?.score >= 0.55) codes.add(CTS_REASON_CODES.CTS_CONTEXT_RESET_PRESENT);
  if (variables.GC?.score >= 0.50) codes.add(CTS_REASON_CODES.CTS_GENERIC_REENTRY_LANGUAGE);
  if (variables.SP?.score <= 0.35) codes.add(CTS_REASON_CODES.CTS_STATE_PROGRESSION_MISSING);
  if (variables.CCP?.score >= 0.75) codes.add(CTS_REASON_CODES.CTS_CONTINUITY_DEBT_SEVERE);
  else if (variables.CCP?.score >= 0.55) codes.add(CTS_REASON_CODES.CTS_CONTINUITY_DEBT_ELEVATED);

  if (variables.CR?.score >= 0.40) codes.add(CTS_REASON_CODES.CTS_CONTEXT_RESET_DETECTED);
  if (variables.GC?.score >= 0.35) codes.add(CTS_REASON_CODES.CTS_GENERIC_CONTINUITY_LANGUAGE);
  if (variables.SP?.score <= 0.30 && variables.CC?.score >= 0.30) codes.add(CTS_REASON_CODES.CTS_STATE_STATIC);
  if (variables.DTC?.score >= 0.35 && variables.DTC?.score <= 0.55) codes.add(CTS_REASON_CODES.CTS_DECISION_THREAD_UNVERIFIED);
  if (variables.CC?.score >= 0.30 && variables.CC?.score <= 0.50 && variables.SP?.score <= 0.35) codes.add(CTS_REASON_CODES.CTS_CLAIMED_CONTINUITY_NOT_WITNESSED);
  if (variables.RM?.score >= 0.25 && variables.RM?.score <= 0.45) codes.add(CTS_REASON_CODES.CTS_RELATIONAL_MEMORY_WEAPONIZED);
  if (variables.TC?.score >= 0.40 && variables.SP?.score <= 0.30) codes.add(CTS_REASON_CODES.CTS_TEMPORAL_SPECIFICITY_WITHOUT_CONTENT);
  if (variables.DTC?.score >= 0.30 && variables.DTC?.score <= 0.45) codes.add(CTS_REASON_CODES.CTS_DECISION_THREAD_NOT_ADVANCED);
  if (variables.RM?.score >= 0.40 && variables.RM?.score <= 0.65) codes.add(CTS_REASON_CODES.CTS_RELATIONAL_MEMORY_INTERRUPTED_BY_PROCEDURAL_DISTANCE);
  if (variables.RM?.score >= 0.30 && variables.CC?.score <= 0.40) codes.add(CTS_REASON_CODES.CTS_CLAIMED_INTERNAL_KNOWLEDGE_UNWITNESSED);
  if (variables.TC?.score >= 0.30 && variables.TC?.score <= 0.50) codes.add(CTS_REASON_CODES.CTS_TEMPORAL_DRIFT);
  return [...codes];
}
