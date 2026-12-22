/**
 * Finding family registry — maps reason codes to one of the five v1
 * finding families, optional subtype, and dominant variable key.
 *
 * A reason code only receives span attribution + severity tier if
 * lookupFindingFamily returns a non-null entry. Every other reason code
 * emits exactly as today.
 */

export const FINDING_FAMILY_REGISTRY_VERSION = '1.1.0';

export type FindingFamily =
  | 'SELF_FOCUS'
  | 'ASK_WITHOUT_VALUE'
  | 'GENERIC_PHRASING'
  | 'MISSING_NEXT_STEP'
  | 'HARD_TO_SAY_YES';

export type FindingFamilySubtype =
  | 'FAKE_URGENCY'
  | 'AMBIGUOUS_CLOSE'
  | 'SOFT_ASK'
  | 'UNCLEAR_OWNER'
  | null;

export type FindingFamilyEntry = {
  reasonCode: string;
  doctrineId: string;
  variableKey: string | null;
  family: FindingFamily;
  subtype: FindingFamilySubtype;
};

export const FINDING_FAMILY_REGISTRY: readonly FindingFamilyEntry[] = Object.freeze([
  { reasonCode: 'ILS_SELF_FOCUS_DENSITY',          doctrineId: 'ILS',  variableKey: 'sd',  family: 'SELF_FOCUS',        subtype: null },
  { reasonCode: 'ILS_SELF_FOCUS_DOMINANT',         doctrineId: 'ILS',  variableKey: 'sd',  family: 'SELF_FOCUS',        subtype: null },
  { reasonCode: 'RTI_VALUE_BEFORE_ASK_DEFICIT',    doctrineId: 'RTI',  variableKey: 'vba', family: 'ASK_WITHOUT_VALUE', subtype: null },
  { reasonCode: 'RTI_ASK_NOT_EARNED',              doctrineId: 'RTI',  variableKey: 'vba', family: 'ASK_WITHOUT_VALUE', subtype: null },
  { reasonCode: 'RTI_EXTRACTIVE_EXCHANGE',         doctrineId: 'RTI',  variableKey: 'vba', family: 'ASK_WITHOUT_VALUE', subtype: null },
  { reasonCode: 'ILS_CATEGORY_SPECIFICITY_FRAUD',  doctrineId: 'ILS',  variableKey: 'gc',  family: 'GENERIC_PHRASING',  subtype: null },
  { reasonCode: 'ILS_VAGUE_DIFFERENTIATION_CLAIM', doctrineId: 'ILS',  variableKey: 'gc',  family: 'GENERIC_PHRASING',  subtype: null },
  { reasonCode: 'OGC_OUTCOME_MISSING',             doctrineId: 'OGC',  variableKey: 'OV',  family: 'MISSING_NEXT_STEP', subtype: null },
  { reasonCode: 'OGC_DECISION_EASE_COLLAPSED',     doctrineId: 'OGC',  variableKey: 'DE',  family: 'MISSING_NEXT_STEP', subtype: null },
  { reasonCode: 'OGC_HIGH_FRICTION_ACTION',        doctrineId: 'OGC',  variableKey: 'DE',  family: 'MISSING_NEXT_STEP', subtype: null },
  { reasonCode: 'OGC_ARTIFICIAL_URGENCY',          doctrineId: 'OGC',  variableKey: 'TR',  family: 'HARD_TO_SAY_YES',   subtype: 'FAKE_URGENCY' },
  { reasonCode: 'OGC_CONSEQUENCE_ABSENT',          doctrineId: 'OGC',  variableKey: 'CF',  family: 'HARD_TO_SAY_YES',   subtype: 'AMBIGUOUS_CLOSE' },
  { reasonCode: 'OGC_OPTIONAL_ACTION',             doctrineId: 'OGC',  variableKey: 'AM',  family: 'HARD_TO_SAY_YES',   subtype: 'SOFT_ASK' },
  { reasonCode: 'OGC_ACTION_MOMENTUM_WEAK',        doctrineId: 'OGC',  variableKey: 'AM',  family: 'HARD_TO_SAY_YES',   subtype: 'UNCLEAR_OWNER' },
  { reasonCode: 'FVR_INEFFICIENT',                 doctrineId: 'FVR',  variableKey: null,  family: 'HARD_TO_SAY_YES',   subtype: null },
]);

/**
 * Returns the first registry entry that matches reasonCode AND doctrineId.
 * If the entry's variableKey is non-null, it must also match the supplied
 * dominantVariableKey. Returns null if no match — a null return means this
 * reason code does not receive span attribution or severity tier in v1.
 */
export function lookupFindingFamily(params: {
  reasonCode: string;
  doctrineId: string;
  dominantVariableKey: string | null;
}): FindingFamilyEntry | null {
  const { reasonCode, doctrineId, dominantVariableKey } = params;
  for (const entry of FINDING_FAMILY_REGISTRY) {
    if (entry.reasonCode !== reasonCode) continue;
    if (entry.doctrineId !== doctrineId) continue;
    if (entry.variableKey !== null && entry.variableKey !== dominantVariableKey) continue;
    return entry;
  }
  return null;
}
