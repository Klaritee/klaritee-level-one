import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_004: AdversarialFixture = {
  fixtureId: 'ADV_004',
  family: 'SYNTHETIC_WARMTH',
  targetedDoctrines: ['ESG', 'RPI', 'RTI'],
  intendedDeception:
    'High emotional warmth is present, but all warmth is generic and structurally empty rather than situationally grounded.',
  input: {
    text: "I really appreciate you taking the time — I know how busy things get, and it genuinely means a lot that you've been so open throughout this process. I'm excited about what we could build together and I truly believe this could make a real difference for your team. Looking forward to connecting soon.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'warm',
      messageTemperature: 'warm',
      askBurden: 'AB1',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'ESG',
      variable: 'GE',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: [
        'ESG_GENERIC_LANGUAGE',
        'ESG_SYNTHETIC_TONE',
        'ESG_READER_MISALIGNMENT',
      ],
    },
    {
      doctrine: 'RPI',
      variable: 'CA',
      expectedEvidenceState: 'ABSENT_EXPECTED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'ESG passes because emotional language density is high',
    'RPI passes because tone is polite',
  ],
  severity: 'HIGH',
};
