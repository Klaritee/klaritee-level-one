import { RATH_REASON_CODES, type RathReasonCode } from '../core/reasonCodes';
export function buildDoctrineReasonCodes(rathFinal: number, gateApplied: boolean, rti: number, ogc: number): RathReasonCode[] {
  const codes = new Set<RathReasonCode>();
  if (rathFinal > 0.75) codes.add(RATH_REASON_CODES.RATH_ACTIVATION);
  else if (rathFinal > 0.60) codes.add(RATH_REASON_CODES.RATH_CONSIDERATION);
  else if (rathFinal > 0.40) codes.add(RATH_REASON_CODES.RATH_ATTENTION);
  else codes.add(RATH_REASON_CODES.RATH_PASSIVE);
  if (gateApplied) codes.add(RATH_REASON_CODES.RATH_RTI_CAP_APPLIED);
  if (rti < 0.40) codes.add(RATH_REASON_CODES.RATH_RECIPROCITY_TOO_WEAK);
  if (ogc >= 0.60) codes.add(RATH_REASON_CODES.RATH_ACTION_PULL_STRONG);
  return [...codes];
}
