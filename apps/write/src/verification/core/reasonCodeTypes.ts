import type { DoctrineId } from './doctrineIds';
import type { LegalResolutionClass } from './truthResolutionClasses';

export const REASON_CODE_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as const;
export type ReasonCodeSeverity = (typeof REASON_CODE_SEVERITIES)[number];

export const ILS_REASON_CODES = [
  'ILS_HIGH_RELEVANCE_GAP',
  'ILS_CONTEXT_MISSING',
  'ILS_AMBIGUOUS_ASK',
  'ILS_VALUE_NOT_TRANSLATED',
  'ILS_NO_TIMING_SIGNAL',
  'ILS_SELF_FOCUS_DOMINANT',
  'ILS_GENERIC_LANGUAGE',
  'ILS_CONTEXT_RESET',
  'ILS_CATEGORY_SPECIFICITY_FRAUD',
  'ILS_BORROWED_METRIC_NOT_TRANSLATED',
  'ILS_STRUCTURAL_GHOST',
  'ILS_OPENING_SPECIFICITY_WEAK',
  'ILS_INTERPRETIVE_BURDEN_ELEVATED',
  'ILS_INTERPRETIVE_BURDEN_SEVERE',
  'ILS_TEMPORAL_CONTEXT_DISPLACED',
  'ILS_ROLE_CONTEXT_FLATTENED',
  'ILS_NON_CLAIMABLE',
  'ILS_INSUFFICIENT_SCOPE',
] as const;

export type IlsReasonCode = (typeof ILS_REASON_CODES)[number];
export type CanonicalReasonCode = IlsReasonCode;

export type DownstreamBatonSignificance = {
  batonMustCarry: boolean;
  transferClass: LegalResolutionClass;
  traceRequirement: 'NONE' | 'BACKWARD_TRACE' | 'FULL_CHAIN';
  notes: string;
};

export type ReasonCodeRecord = {
  doctrine: DoctrineId;
  variable: string;
  reasonCode: CanonicalReasonCode;
  label: string;
  description: string;
  triggerConditions: string[];
  explanationTemplate: string;
  severity: ReasonCodeSeverity;
  downstreamSignificance: DownstreamBatonSignificance;
};

export type ReasonCodeRegistryEntry = Omit<ReasonCodeRecord, 'variable'> & {
  variable: '*' | string;
};
