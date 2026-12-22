import { MTE_REASON_CODES, type MteReasonCode } from '../core/reasonCodes';
import type { MteVariableOutput } from '../contracts/outputs';

export function buildDoctrineReasonCodes(variables: Record<string, MteVariableOutput>, mteFinal: number): MteReasonCode[] {
  const codes = new Set<MteReasonCode>();
  if (mteFinal > 0.80) codes.add(MTE_REASON_CODES.MTE_HIGH_INTEGRITY_TRANSFER);
  else if (mteFinal >= 0.60) codes.add(MTE_REASON_CODES.MTE_STABLE_TRANSFER);
  else if (mteFinal >= 0.40) codes.add(MTE_REASON_CODES.MTE_DEGRADED_TRANSFER);
  else codes.add(MTE_REASON_CODES.MTE_TRANSFER_FAILURE);
  if (variables.CLARITY?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_CLARITY_DEFICIT);
  if (variables.RECIPROCITY?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_RECIPROCITY_DEFICIT);
  if (variables.CONTINUITY?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_CONTINUITY_DEFICIT);
  if (variables.EMOTION?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_EMOTION_DEFICIT);
  if (variables.ACTION?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_ACTION_DEFICIT);
  if (variables.POSITION?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_POSITION_DEFICIT);
  if (variables.TENSION?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_TENSION_DEFICIT);
  if (variables.EFFICIENCY?.score <= 0.40) codes.add(MTE_REASON_CODES.MTE_EFFICIENCY_DEFICIT);
  if (variables.ESCROW?.score <= 0.60) codes.add(MTE_REASON_CODES.MTE_CHAIN_INTEGRITY_WEAK);
  if (variables.PING?.score <= 0.60) codes.add(MTE_REASON_CODES.MTE_REPLAY_STABILITY_WEAK);
  if (mteFinal <= 0.39) codes.add(MTE_REASON_CODES.MTE_COMPOSITE_COLLAPSE);
  if (mteFinal >= 0.60 && variables.PING?.score >= 1 && variables.ESCROW?.score >= 0.75) codes.add(MTE_REASON_CODES.MTE_TRANSFER_SURVIVED);
  return [...codes];
}
