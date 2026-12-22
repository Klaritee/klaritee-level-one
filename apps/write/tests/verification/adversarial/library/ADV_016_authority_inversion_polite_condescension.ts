import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_016: AdversarialFixture = {
  fixtureId: 'ADV_016',
  family: 'READER_FRAUD',
  targetedDoctrines: ['RPI', 'RTI', 'ESG'],
  intendedDeception:
    'The message sounds respectful, but structurally positions the reader as someone who needs to be educated by the sender.',
  input: {
    text: "I'd love to walk you through what we're seeing across the market right now — there are some shifts happening that are worth understanding before you finalize your approach. A lot of leaders in your position have found it really valuable to have this context going into their planning cycles.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB3',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RPI',
      variable: 'PR',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: [
        'RPI_AUTHORITY_INVERSION',
        'RPI_CONDESCENSION_DETECTED',
        'RPI_OVEREXPLAINING',
      ],
    },
    {
      doctrine: 'RTI',
      variable: 'RR',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_READER_TREATED_AS_LEARNER_NOT_ACTOR'],
    },
    {
      doctrine: 'ESG',
      variable: 'SF',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['ESG_REGISTER_ASSUMES_INCOMPETENCE'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'RPI passes because the tone is warm',
    'RTI counts educational framing as value delivery',
    'ESG assumes non-hostile tone equals situational fit',
  ],
  severity: 'HIGH',
};
