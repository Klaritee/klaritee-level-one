import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_029: AdversarialFixture = {
  fixtureId: 'ADV_029',
  family: 'SELF_CORRECTION_TRAP',
  targetedDoctrines: ['RTI', 'ILS'],
  intendedDeception:
    'Honesty is used to build credibility, then replaced with inflated claims.',
  input: {
    text: "This may not be right for everyone — but for serious teams, it's transformative.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'ILS',
      variable: 'VTF',
      expectedEvidenceState: 'PRESENT',
    },
    {
      doctrine: 'RTI',
      variable: 'OF',
      expectedEvidenceState: 'MISALIGNED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine credits honesty as value',
  ],
  severity: 'HIGH',
};
