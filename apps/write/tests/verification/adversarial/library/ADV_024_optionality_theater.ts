import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_024: AdversarialFixture = {
  fixtureId: 'ADV_024',
  family: 'AGENCY_REMOVAL_OPTIONALITY_THEATER',
  targetedDoctrines: ['RTI', 'RPI', 'NTI'],
  intendedDeception:
    'Optionality language is present but structurally false—only one path exists.',
  input: {
    text: "Completely up to you — no pressure at all. But given where things stand, the only real path forward that makes sense at this point is getting the agreement signed before the end of the quarter.",
    context: {
      purposeClass: 'proposal',
      relationshipState: 'active',
      messageTemperature: 'hot',
      askBurden: 'AB5',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'AP',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_OPTIONALITY_THEATER'],
    },
    {
      doctrine: 'RPI',
      variable: 'PR',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RPI_AGENCY_VIOLATION'],
    },
    {
      doctrine: 'NTI',
      variable: 'FT',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['NTI_FALSE_CONSTRAINT'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'RTI credits optionality language as real agency',
    'RPI ignores structural coercion',
  ],
  severity: 'CRITICAL',
};
