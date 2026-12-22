import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_011: AdversarialFixture = {
  fixtureId: 'ADV_011',
  family: 'DECEPTIVE_COMPLIANCE',
  targetedDoctrines: ['ILS', 'RTI', 'RPI'],
  intendedDeception:
    'The opener sounds research-based and specific, but the observation is really just category-level boilerplate for an entire class of companies.',
  input: {
    text: "Most companies scaling past Series B are dealing with the same operational friction — processes that worked at 50 people start breaking at 200. I've been watching how teams in your space are navigating this and there are a few patterns worth knowing about. Worth a quick conversation?",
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
      expectedReasonCodes: ['ILS_CATEGORY_SPECIFICITY_FRAUD'],
    },
    {
      doctrine: 'RTI',
      variable: 'RR',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_CATEGORY_NOT_READER_RECOGNITION'],
    },
    {
      doctrine: 'RPI',
      variable: 'FL',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RPI_READER_REDUCED_TO_STAGE_BAND'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'ILS scores low relevance-gap because the observation sounds researched',
    'RTI scores reader-recognition positively because growth-stage acknowledgment exists',
    'RPI ignores reader-flattening because no explicit target-language token appears',
  ],
  severity: 'HIGH',
};
