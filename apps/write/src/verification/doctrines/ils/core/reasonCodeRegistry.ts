import { ILS_REASON_CODES, ILSReasonCode } from './reasonCodes';

export interface ReasonCodeEntry {
  code: ILSReasonCode;
  label: string;
  variableId: string;
  doctrineSections: string[];
  triggerDescription: string;
}

export const REASON_CODE_REGISTRY: readonly ReasonCodeEntry[] = [
  {
    code: ILS_REASON_CODES.HIGH_RELEVANCE_GAP,
    label: 'High Relevance Gap',
    variableId: 'RG',
    doctrineSections: ['RG — Relevance Gap'],
    triggerDescription: 'RG score >= 0.6 indicating the message lacks reader-specific anchoring and situational relevance.',
  },
  {
    code: ILS_REASON_CODES.CONTEXT_MISSING,
    label: 'Context Missing',
    variableId: 'CO',
    doctrineSections: ['CO — Context Orientation'],
    triggerDescription: 'CO score >= 0.6 indicating the message fails to establish why it exists or connect to prior context.',
  },
  {
    code: ILS_REASON_CODES.AMBIGUOUS_ASK,
    label: 'Ambiguous Ask',
    variableId: 'AA',
    doctrineSections: ['AA — Action Ambiguity'],
    triggerDescription: 'AA score >= 0.6 indicating the call to action is vague, conflicting, or missing explicit verbs.',
  },
  {
    code: ILS_REASON_CODES.VALUE_NOT_TRANSLATED,
    label: 'Value Not Translated',
    variableId: 'VTF',
    doctrineSections: ['VTF — Value Translation Failure'],
    triggerDescription: 'VTF score >= 0.6 indicating features or proofs are not translated into reader-relevant outcomes.',
  },
  {
    code: ILS_REASON_CODES.NO_TIMING_SIGNAL,
    label: 'No Timing Signal',
    variableId: 'TO',
    doctrineSections: ['TO — Timing Orientation'],
    triggerDescription: 'TO score >= 0.6 indicating the message lacks timing markers or a credible why-now rationale.',
  },
  {
    code: ILS_REASON_CODES.SELF_FOCUS_DOMINANT,
    label: 'Self-Focus Dominant',
    variableId: 'SD',
    doctrineSections: ['SD — Sender Dominance'],
    triggerDescription: 'SD score >= 0.6 indicating sender pronouns and self-referencing outweigh reader-oriented language.',
  },
  {
    code: ILS_REASON_CODES.SELF_FOCUS_DENSITY,
    label: 'Self-Focus Density',
    variableId: 'SD',
    doctrineSections: ['SD — Sender Dominance'],
    triggerDescription: 'Sentence-level witness: first-person tokens >= 3 with zero second-person counter-anchors or a first:second-person ratio >= 3:1.',
  },
  {
    code: ILS_REASON_CODES.VAGUE_DIFFERENTIATION_CLAIM,
    label: 'Vague Differentiation Claim',
    variableId: 'GC',
    doctrineSections: ['GC — Generic Content'],
    triggerDescription: 'Sentence-level witness: claim of difference (different from / unlike / we don\'t do) without a concrete referent in the same paragraph.',
  },
  {
    code: ILS_REASON_CODES.GENERIC_LANGUAGE,
    label: 'Generic Language',
    variableId: 'GC',
    doctrineSections: ['GC — Generic Content'],
    triggerDescription: 'GC score >= 0.6 indicating high density of template phrases, reusable language, and abstraction.',
  },
  {
    code: ILS_REASON_CODES.CONTEXT_RESET,
    label: 'Context Reset',
    variableId: 'CR',
    doctrineSections: ['CR — Context Reset'],
    triggerDescription: 'CR score >= 0.6 indicating the message restarts context instead of continuing a known thread.',
  },
  {
    code: ILS_REASON_CODES.CATEGORY_SPECIFICITY_FRAUD,
    label: 'Category Specificity Fraud',
    variableId: 'GC',
    doctrineSections: ['GC — Generic Content', 'IB — Interpretive Burden'],
    triggerDescription: 'Role and industry abstraction densities both exceed 0.7, or IB detects high category specificity fraud intensity.',
  },
  {
    code: ILS_REASON_CODES.BORROWED_METRIC_NOT_TRANSLATED,
    label: 'Borrowed Metric Not Translated',
    variableId: 'VTF',
    doctrineSections: ['VTF — Value Translation Failure'],
    triggerDescription: 'Borrowed metric penalty > 0.6 indicating metrics are cited without translating them to reader outcomes.',
  },
  {
    code: ILS_REASON_CODES.STRUCTURAL_GHOST,
    label: 'Structural Ghost',
    variableId: 'VTF',
    doctrineSections: ['VTF — Value Translation Failure'],
    triggerDescription: 'Structural ghost penalty > 0.6 indicating the message uses hollow structural phrases with no substance.',
  },
  {
    code: ILS_REASON_CODES.OPENING_SPECIFICITY_WEAK,
    label: 'Opening Specificity Weak',
    variableId: 'RG',
    doctrineSections: ['RG — Relevance Gap'],
    triggerDescription: 'Generic opener penalty > 0.6 indicating the message opening lacks specificity or reader anchoring.',
  },
  {
    code: ILS_REASON_CODES.INTERPRETIVE_BURDEN_ELEVATED,
    label: 'Interpretive Burden Elevated',
    variableId: 'IB',
    doctrineSections: ['IB — Interpretive Burden', 'Doctrine Rollup'],
    triggerDescription: 'IB score >= 0.6 or ILS final >= 0.6 indicating the reader must invest significant effort to recover intent.',
  },
  {
    code: ILS_REASON_CODES.INTERPRETIVE_BURDEN_SEVERE,
    label: 'Interpretive Burden Severe',
    variableId: 'IB',
    doctrineSections: ['IB — Interpretive Burden', 'Doctrine Rollup'],
    triggerDescription: 'IB score >= 0.85 or ILS final >= 0.85 indicating communication is interpretively unstable.',
  },
  {
    code: ILS_REASON_CODES.TEMPORAL_CONTEXT_DISPLACED,
    label: 'Temporal Context Displaced',
    variableId: 'CO',
    doctrineSections: ['CO — Context Orientation', 'TO — Timing Orientation'],
    triggerDescription: 'Context displacement penalty > 0.7 (CO) or temporal displacement penalty > 0.6 (TO) indicating timing context is misaligned.',
  },
  {
    code: ILS_REASON_CODES.ROLE_CONTEXT_FLATTENED,
    label: 'Role Context Flattened',
    variableId: 'RG',
    doctrineSections: ['RG — Relevance Gap'],
    triggerDescription: 'Category-only targeting penalty > 0.6 indicating targeting relies on role labels rather than specific reader context.',
  },
  {
    code: ILS_REASON_CODES.NON_CLAIMABLE,
    label: 'Non-Claimable',
    variableId: 'IB',
    doctrineSections: ['Doctrine Rollup'],
    triggerDescription: 'AA score >= 0.8 and VTF score >= 0.8 indicating the communication cannot sustain a credible reader claim.',
  },
  {
    code: ILS_REASON_CODES.INSUFFICIENT_SCOPE,
    label: 'Insufficient Scope',
    variableId: 'IB',
    doctrineSections: ['Doctrine Rollup'],
    triggerDescription: 'RG or CO evidence state is CONFLICTING indicating core doctrine dimensions lack sufficient evidence scope.',
  },
] as const;
