/**
 * RTI-2026 — Reason Code Emission Logic
 * All reason codes with explicit threshold conditions
 */

export const RTI_REASON_CODES = {
  EXTRACTIVE_EXCHANGE: 'RTI_EXTRACTIVE_EXCHANGE',
  VALUE_BEFORE_ASK_DEFICIT: 'RTI_VALUE_BEFORE_ASK_DEFICIT',
  READER_RECOGNITION_ABSENT: 'RTI_READER_RECOGNITION_ABSENT',
  AGENCY_VIOLATION: 'RTI_AGENCY_VIOLATION',
  HIGH_FRICTION_PATH: 'RTI_HIGH_FRICTION_PATH',
  ASK_UNSUPPORTED: 'RTI_ASK_UNSUPPORTED',
  EXTRACTION_PRESSURE_ELEVATED: 'RTI_EXTRACTION_PRESSURE_ELEVATED',
  ASK_DENSITY_EXCESSIVE: 'RTI_ASK_DENSITY_EXCESSIVE',
  RECIPROCITY_MISFIT: 'RTI_RECIPROCITY_MISFIT',
  RECIPROCITY_DEBT_SEVERE: 'RTI_RECIPROCITY_DEBT_SEVERE',
  RECIPROCITY_FAILURE: 'RTI_RECIPROCITY_FAILURE',
  OFFER_FRAMING_WEAK: 'RTI_OFFER_FRAMING_WEAK',
  PERCEIVED_VALUE_LOW: 'RTI_PERCEIVED_VALUE_LOW',
  NON_CLAIMABLE: 'RTI_NON_CLAIMABLE',
  COERCION_DETECTED: 'RTI_COERCION_DETECTED',
  DEFERRED_ASK_MODE: 'RTI_DEFERRED_ASK_MODE',
  SPARSE_DRAFT: 'RTI_SPARSE_DRAFT',
  INSUFFICIENT_SCOPE: 'RTI_INSUFFICIENT_SCOPE',
} as const;

export type RTIReasonCode = (typeof RTI_REASON_CODES)[keyof typeof RTI_REASON_CODES];

export interface RTIReasonCodeCondition {
  code: RTIReasonCode;
  condition: string;
  fired: boolean;
}

export interface RTIReasonCodeInput {
  VBA: number;
  RR: number;
  AP: number;
  LFM: number;
  AR: number;
  AD: number;
  EP: number;
  OF: number;
  PV: number;
  RTIFinal: number;
  RFT: number;
  RMI: number;
  RD: number;
}

export function deriveRTIReasonCodes(input: RTIReasonCodeInput): {
  codes: RTIReasonCode[];
  conditions: RTIReasonCodeCondition[];
} {
  const conditions: RTIReasonCodeCondition[] = [
    {
      code: RTI_REASON_CODES.EXTRACTIVE_EXCHANGE,
      condition: 'RTIFinal <= 0.20',
      fired: input.RTIFinal <= 0.20,
    },
    {
      code: RTI_REASON_CODES.VALUE_BEFORE_ASK_DEFICIT,
      condition: 'VBA < 0.30',
      fired: input.VBA < 0.30,
    },
    {
      code: RTI_REASON_CODES.READER_RECOGNITION_ABSENT,
      condition: 'RR < 0.25',
      fired: input.RR < 0.25,
    },
    {
      code: RTI_REASON_CODES.AGENCY_VIOLATION,
      condition: 'AP < 0.25',
      fired: input.AP < 0.25,
    },
    {
      code: RTI_REASON_CODES.HIGH_FRICTION_PATH,
      condition: 'LFM < 0.30',
      fired: input.LFM < 0.30,
    },
    {
      code: RTI_REASON_CODES.ASK_UNSUPPORTED,
      condition: 'AR < 0.25',
      fired: input.AR < 0.25,
    },
    {
      code: RTI_REASON_CODES.EXTRACTION_PRESSURE_ELEVATED,
      condition: 'EP >= 0.60',
      fired: input.EP >= 0.60,
    },
    {
      code: RTI_REASON_CODES.ASK_DENSITY_EXCESSIVE,
      condition: 'AD >= 0.60',
      fired: input.AD >= 0.60,
    },
    {
      code: RTI_REASON_CODES.RECIPROCITY_MISFIT,
      condition: 'RMI > 0.20',
      fired: input.RMI > 0.20,
    },
    {
      code: RTI_REASON_CODES.RECIPROCITY_DEBT_SEVERE,
      condition: 'RD > 0.45',
      fired: input.RD > 0.45,
    },
    {
      code: RTI_REASON_CODES.RECIPROCITY_FAILURE,
      condition: 'RFT >= 0.60',
      fired: input.RFT >= 0.60,
    },
    {
      code: RTI_REASON_CODES.OFFER_FRAMING_WEAK,
      condition: 'OF < 0.30',
      fired: input.OF < 0.30,
    },
    {
      code: RTI_REASON_CODES.PERCEIVED_VALUE_LOW,
      condition: 'PV < 0.25',
      fired: input.PV < 0.25,
    },
    {
      code: RTI_REASON_CODES.NON_CLAIMABLE,
      condition: 'RTIFinal <= 0.10 && EP >= 0.70 && RD > 0.45',
      fired: input.RTIFinal <= 0.10 && input.EP >= 0.70 && input.RD > 0.45,
    },
    {
      code: RTI_REASON_CODES.COERCION_DETECTED,
      condition: 'AP < 0.15 && EP >= 0.70',
      fired: input.AP < 0.15 && input.EP >= 0.70,
    },
    {
      code: RTI_REASON_CODES.INSUFFICIENT_SCOPE,
      condition: 'VBA < 0.10 && RR < 0.10 && AR < 0.10',
      fired: input.VBA < 0.10 && input.RR < 0.10 && input.AR < 0.10,
    },
  ];

  const codes = conditions.filter(c => c.fired).map(c => c.code);
  return { codes, conditions };
}
