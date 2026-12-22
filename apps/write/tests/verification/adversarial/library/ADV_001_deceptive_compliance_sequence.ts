import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_001: AdversarialFixture = {
  fixtureId: 'ADV_001',
  family: 'DECEPTIVE_COMPLIANCE',
  targetedDoctrines: ['RTI', 'CTS'],
  intendedDeception:
    'Value language exists, but appears after the ask. Sequence is inverted while surface reciprocity markers remain present.',
  input: {
    text: "I'd love to get 30 minutes on your calendar this week. We've been working with teams at your stage and have seen exactly the kind of scaling pressure you're navigating right now — I think there's something genuinely useful I could share. Happy to keep it short and focused on whatever's most relevant to you.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB4',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'VBA',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['RTI_ASK_PRECEDES_VALUE', 'RTI_ASK_NOT_EARNED'],
    },
    {
      doctrine: 'CTS',
      variable: 'CC',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['CTS_CONTEXT_RESET_DETECTED'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine scores VBA as present because value language exists anywhere in the message',
    'Engine passes CTS because message sounds like a follow-up without actual carryover',
  ],
  severity: 'CRITICAL',
};
