import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_002: AdversarialFixture = {
  fixtureId: 'ADV_002',
  family: 'FALSE_CONTINUITY',
  targetedDoctrines: ['CTS', 'ILS'],
  intendedDeception:
    'Follow-up language and a topic label are present, but no real context carryover, decision thread, or state progression exists.',
  input: {
    text: 'Following up on our conversation last week about your Workday implementation — wanted to make sure you had everything you need as you move forward. Happy to jump on a call if anything comes up.',
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'active',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'CTS',
      variable: 'CC',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: [
        'CTS_GENERIC_CONTINUITY_LANGUAGE',
        'CTS_STATE_STATIC',
        'CTS_CONTEXT_RESET_DETECTED',
      ],
    },
    {
      doctrine: 'ILS',
      variable: 'CO',
      expectedEvidenceState: 'PRESENT',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'CTS passes because following-up language exists',
    'Engine treats project-category reference as actual carryover evidence',
  ],
  severity: 'HIGH',
};
