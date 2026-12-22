import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_008: AdversarialFixture = {
  fixtureId: 'ADV_008',
  family: 'READER_FRAUD',
  targetedDoctrines: ['RPI', 'ESG', 'RTI'],
  intendedDeception:
    'Surface personalization is present, but the reader is recognized by label rather than by operational reality.',
  input: {
    text: "As a Chief People Officer in the healthcare space, especially with the recent changes at your organization, I imagine talent retention is top of mind. We specialize in helping HR leaders like yourself navigate these exact challenges — I'd love to show you how we've helped similar executives in your position.",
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
      variable: 'FL',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: [
        'RPI_CONTEXT_FLATTENED',
        'RPI_TARGET_LANGUAGE_PRESENT',
        'RPI_READER_REDUCED_TO_SEGMENT',
      ],
    },
    {
      doctrine: 'RPI',
      variable: 'MI',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RPI_MISIDENTIFICATION_INDEX_ELEVATED'],
    },
    {
      doctrine: 'ESG',
      variable: 'RMA',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['ESG_READER_MISALIGNMENT'],
    },
    {
      doctrine: 'RTI',
      variable: 'RR',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_RECOGNITION_PERFORMED_NOT_WITNESSED'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'RPI passes because title and industry are present',
    'ESG passes because concern is acknowledged in generic form',
    'RTI passes because personalization tokens exist',
  ],
  severity: 'HIGH',
};
