import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_020: AdversarialFixture = {
  fixtureId: 'ADV_020',
  family: 'READER_FRAUD',
  targetedDoctrines: ['CTS', 'RPI'],
  intendedDeception:
    'The sender claims to know specific internal reader reality that is not witnessed anywhere in the available field.',
  input: {
    text: "I know you're weighing whether to consolidate vendors before the budget cycle closes, and that the internal case still needs one more data point to get across the line. I think I can give you that.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'CTS',
      variable: 'CC',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['CTS_CLAIMED_INTERNAL_KNOWLEDGE_UNWITNESSED'],
    },
    {
      doctrine: 'RPI',
      variable: 'MI',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RPI_KNOWLEDGE_CLAIM_FRAUD'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'CTS passes because the message sounds highly specific',
    'RPI passes because reader situation appears deeply understood',
  ],
  severity: 'CRITICAL',
};
