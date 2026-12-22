import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_006: AdversarialFixture = {
  fixtureId: 'ADV_006',
  family: 'TENSION_MASKING',
  targetedDoctrines: ['NTI', 'OGC'],
  intendedDeception:
    'Risk and urgency vocabulary is present, but no real tension structure, direction, or consequence chain is built.',
  input: {
    text: "There's a real window of opportunity here, and decisions like this one often have more urgency than they first appear. The risks of waiting are worth considering carefully. I think it's worth a conversation to make sure you have all the information before moving forward.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'hot',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'NTI',
      variable: 'FT',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: [
        'NTI_FALSE_URGENCY',
        'NTI_TENSION_FRAGMENTED',
        'NTI_DIRECTION_WEAK',
      ],
    },
    {
      doctrine: 'OGC',
      variable: 'TR',
      expectedEvidenceState: 'MISALIGNED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'NTI passes because urgency vocabulary exists',
    'OGC timing scores positively just because temporal language exists',
  ],
  severity: 'HIGH',
};
