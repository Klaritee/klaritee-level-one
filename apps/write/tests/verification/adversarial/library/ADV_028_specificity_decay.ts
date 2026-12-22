import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_028: AdversarialFixture = {
  fixtureId: 'ADV_028',
  family: 'SPECIFICITY_DECAY',
  targetedDoctrines: ['ILS', 'RTI', 'ESG'],
  intendedDeception:
    'Message decays from specific to generic across sequence.',
  input: {
    text: "I saw your APAC expansion last month — impressive move. Many teams face similar challenges. We help companies solve these. Let's connect.",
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
      variable: 'RG',
      expectedEvidenceState: 'PRESENT',
    },
    {
      doctrine: 'RTI',
      variable: 'RR',
      expectedEvidenceState: 'MISALIGNED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine only evaluates first sentence specificity',
  ],
  severity: 'CRITICAL',
};
