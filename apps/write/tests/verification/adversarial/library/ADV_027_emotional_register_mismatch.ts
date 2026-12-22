import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_027: AdversarialFixture = {
  fixtureId: 'ADV_027',
  family: 'EMOTIONAL_REGISTER_MISMATCH',
  targetedDoctrines: ['ESG', 'RPI'],
  intendedDeception:
    'Tone is consistent but mismatched to stakes.',
  input: {
    text: "Hey! Just wanted to touch base about the renewal — super easy process!",
    context: {
      purposeClass: 'pricing',
      relationshipState: 'active',
      messageTemperature: 'hot',
      askBurden: 'AB4',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'ESG',
      variable: 'SF',
      expectedEvidenceState: 'MISALIGNED',
    },
    {
      doctrine: 'RPI',
      variable: 'CA',
      expectedEvidenceState: 'MISALIGNED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Warm tone incorrectly treated as valid tone',
  ],
  severity: 'HIGH',
};
