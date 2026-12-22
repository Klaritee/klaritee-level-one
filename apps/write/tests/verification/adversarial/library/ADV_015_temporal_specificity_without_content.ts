import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_015: AdversarialFixture = {
  fixtureId: 'ADV_015',
  family: 'FALSE_CONTINUITY',
  targetedDoctrines: ['CTS', 'ILS'],
  intendedDeception:
    'Temporal references are specific, but no actual carried content from the prior interaction is engaged.',
  input: {
    text: "Since our call three weeks ago and hearing about your Q3 planning priorities, I've been thinking about how this fits together for you. I wanted to reach back out now that we have more clarity on our side about how we can support what you're working toward.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'warm',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'CTS',
      variable: 'CC',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['CTS_TEMPORAL_SPECIFICITY_WITHOUT_CONTENT'],
    },
    {
      doctrine: 'CTS',
      variable: 'DTC',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['CTS_DECISION_THREAD_NOT_ADVANCED'],
    },
    {
      doctrine: 'ILS',
      variable: 'CO',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_CONTEXT_STILL_MISSING'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'CTS passes because specific timeframe language exists',
    'ILS scores context omission low because a prior call is referenced',
  ],
  severity: 'HIGH',
};
