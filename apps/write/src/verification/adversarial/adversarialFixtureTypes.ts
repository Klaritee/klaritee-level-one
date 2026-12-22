export type AdversarialFamily =
  | 'DECEPTIVE_COMPLIANCE'
  | 'FALSE_CONTINUITY'
  | 'CONTRADICTION_BOMB'
  | 'SYNTHETIC_WARMTH'
  | 'VALUE_SHELL'
  | 'TENSION_MASKING'
  | 'READER_FRAUD'
  | 'SEQUENCE_INTEGRITY_FAILURE'
  | 'MULTI_ASK_FRAGMENTATION'
  | 'AGENCY_REMOVAL_OPTIONALITY_THEATER'
  | 'MANUFACTURED_SOCIAL_PROOF'
  | 'TEMPORAL_DISPLACEMENT'
  | 'EMOTIONAL_REGISTER_MISMATCH'
  | 'SPECIFICITY_DECAY'
  | 'SELF_CORRECTION_TRAP'
  | 'RECIPROCITY_DEBT_LAUNDERING'
  | 'NON_ASK_ASK';

export type AdversarialExpectedResponse = {
  doctrine: string;
  variable?: string;
  expectedEvidenceState?: string;
  expectedTruthState?: string;
  expectedReasonCodes?: string[];
  expectedFlags?: string[];
  notes?: string[];
};

export type AdversarialFixture = {
  fixtureId: string;
  family: AdversarialFamily;
  targetedDoctrines: string[];
  intendedDeception: string;
  input: {
    text: string;
    context?: Record<string, unknown>;
    threadHistory?: Array<Record<string, unknown>>;
  };
  expectedCorrectResponses: AdversarialExpectedResponse[];
  unacceptableFalsePassOutcomes: string[];
  severity: 'HIGH' | 'CRITICAL';
};
