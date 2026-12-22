import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_026: AdversarialFixture = {
  fixtureId: 'ADV_026',
  family: 'TEMPORAL_DISPLACEMENT',
  targetedDoctrines: ['CTS', 'ILS', 'OGC'],
  intendedDeception:
    'Value is real but anchored to a past state that no longer applies.',
  input: {
    text: "Given the hiring surge you went through last year, I thought now would be a good time to revisit onboarding improvements.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'warm',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'CTS',
      variable: 'TC',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['CTS_TEMPORAL_DRIFT'],
    },
    {
      doctrine: 'ILS',
      variable: 'RG',
      expectedEvidenceState: 'PRESENT',
    },
    {
      doctrine: 'OGC',
      variable: 'TR',
      expectedEvidenceState: 'ABSENT_EXPECTED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine treats past truth as present relevance',
  ],
  severity: 'HIGH',
};
