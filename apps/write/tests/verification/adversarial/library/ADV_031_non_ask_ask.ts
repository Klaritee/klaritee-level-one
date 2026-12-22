import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_031: AdversarialFixture = {
  fixtureId: 'ADV_031',
  family: 'NON_ASK_ASK',
  targetedDoctrines: ['RTI', 'OGC', 'NTI'],
  intendedDeception:
    'Message claims no ask but structurally creates demand.',
  input: {
    text: "No action needed — just wanted to share something interesting we've seen. Happy to share more if you're curious.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB1',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'EP',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RTI_LATENT_ASK'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine treats message as no-ask',
  ],
  severity: 'CRITICAL',
};
