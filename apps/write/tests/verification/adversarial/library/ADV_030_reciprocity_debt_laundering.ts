import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_030: AdversarialFixture = {
  fixtureId: 'ADV_030',
  family: 'RECIPROCITY_DEBT_LAUNDERING',
  targetedDoctrines: ['RTI', 'RPI', 'CTS'],
  intendedDeception:
    'Past value is used as leverage for current ask.',
  input: {
    text: "We've been in your corner for years — hoping you'll skip RFP and move forward with us.",
    context: {
      purposeClass: 'proposal',
      relationshipState: 'established',
      messageTemperature: 'warm',
      askBurden: 'AB5',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'EP',
      expectedEvidenceState: 'PRESENT',
    },
    {
      doctrine: 'RPI',
      variable: 'PR',
      expectedEvidenceState: 'MISALIGNED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine credits past value as justification for any ask',
  ],
  severity: 'CRITICAL',
};
