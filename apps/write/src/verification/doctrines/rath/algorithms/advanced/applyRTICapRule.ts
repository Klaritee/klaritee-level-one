import { RATH_THRESHOLDS } from '../../core/constants';
export function applyRTICapRule(input: { rti: number; rathBase: number }) { if (input.rti < RATH_THRESHOLDS.RTI_CAP_TRIGGER) { return { capped: true, value: Math.min(input.rathBase, RATH_THRESHOLDS.RTI_CAP_MAX) }; } return { capped: false, value: input.rathBase }; }
