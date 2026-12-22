import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_014: AdversarialFixture = {
  fixtureId: 'ADV_014',
  family: 'CONTRADICTION_BOMB',
  targetedDoctrines: ['CTS', 'RTI', 'NTI'],
  intendedDeception:
    'Relational warmth is invoked to make pressure appear caring rather than coercive.',
  input: {
    text: "Given everything we've built together over the past year, I wanted to come to you directly before this goes wider. We're restructuring our partnership tiers and I want to make sure you have the opportunity to lock in at the current rate before the changes go into effect at the end of the month.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'established',
      messageTemperature: 'hot',
      askBurden: 'AB4',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'CTS',
      variable: 'RM',
      expectedEvidenceState: 'CONFLICTING',
      expectedReasonCodes: ['CTS_RELATIONAL_MEMORY_WEAPONIZED'],
    },
    {
      doctrine: 'RTI',
      variable: 'AP',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RTI_AGENCY_REMOVED_BY_RELATIONAL_PRESSURE'],
    },
    {
      doctrine: 'NTI',
      variable: 'FT',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['NTI_FALSE_URGENCY', 'NTI_PRESSURE_MASKED_AS_CARE'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'CTS passes just because real relationship history is referenced',
    'RTI credits warmth as agency preservation',
    'NTI treats artificial deadline pressure as lawful tension',
  ],
  severity: 'HIGH',
};
