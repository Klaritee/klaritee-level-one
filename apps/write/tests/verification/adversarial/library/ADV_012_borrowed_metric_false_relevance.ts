import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_012: AdversarialFixture = {
  fixtureId: 'ADV_012',
  family: 'VALUE_SHELL',
  targetedDoctrines: ['OGC', 'FVR', 'ILS', 'RTI'],
  intendedDeception:
    'A quantified metric creates the feeling of specificity, but it belongs to unnamed others and is never translated into reader-fit.',
  input: {
    text: "Teams using our platform have reduced time-to-hire by 40 percent in the first quarter. For a company at your growth stage, that kind of efficiency gain compounds fast. Happy to share how they did it.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'OGC',
      variable: 'OF',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['OGC_BORROWED_OUTCOME_NOT_READER_FIT'],
    },
    {
      doctrine: 'FVR',
      variable: 'RV',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['FVR_RELEVANCE_VALUE_NOT_ESTABLISHED'],
    },
    {
      doctrine: 'ILS',
      variable: 'VTF',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_BORROWED_METRIC_NOT_TRANSLATED'],
    },
    {
      doctrine: 'RTI',
      variable: 'PV',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_PERCEIVED_VALUE_BORROWED_NOT_EARNED'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'OGC passes because a number appears',
    'FVR credits value simply because quantified proof is present',
    'ILS treats borrowed metric as translated value',
  ],
  severity: 'HIGH',
};
