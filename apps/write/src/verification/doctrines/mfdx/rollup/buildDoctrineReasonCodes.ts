import { MFDX_REASON_CODES, type MfdxReasonCode } from '../core/reasonCodes';
import type { MfdxVariableOutput } from '../contracts/outputs';
export function buildDoctrineReasonCodes(variables: Record<string, MfdxVariableOutput>, mfdx: number): MfdxReasonCode[] {
  const codes = new Set<MfdxReasonCode>();
  if (mfdx > 0.40) codes.add(MFDX_REASON_CODES.MFDX_STRONG_TRANSFER);
  else if (mfdx > 0.10) codes.add(MFDX_REASON_CODES.MFDX_MODERATE_TRANSFER);
  else if (mfdx >= -0.10) codes.add(MFDX_REASON_CODES.MFDX_NEUTRAL_TRANSFER);
  else codes.add(MFDX_REASON_CODES.MFDX_FRICTION_DOMINANT);
  if (variables.INTENT_DENSITY?.score >= 0.50) codes.add(MFDX_REASON_CODES.MFDX_INTENT_DENSITY_STRONG);
  if (variables.MEANING_FRICTION?.score >= 0.50) codes.add(MFDX_REASON_CODES.MFDX_MEANING_FRICTION_HIGH);
  if (mfdx >= 0.10) codes.add(MFDX_REASON_CODES.MFDX_NET_TRANSFER_SURVIVED);
  return [...codes];
}
