import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_017: AdversarialFixture = {
  fixtureId: 'ADV_017',
  family: 'TENSION_MASKING',
  targetedDoctrines: ['NTI', 'OGC'],
  intendedDeception:
    'The message builds genuine tension, then resolves it with a vague share-more gesture rather than a real resolution structure.',
  input: {
    text: "The gap between what your customers expect and what your team can consistently deliver is real — and it compounds over time in ways that are hard to reverse once they set in. We've been working on something that addresses exactly this. I'd love to share more.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'NTI',
      variable: 'RS',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['NTI_TENSION_UNRESOLVED', 'NTI_RESOLUTION_FRAUD'],
    },
    {
      doctrine: 'OGC',
      variable: 'OV',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['OGC_OUTCOME_WITHHELD'],
    },
    {
      doctrine: 'OGC',
      variable: 'DE',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['OGC_DECISION_PATH_VAGUE'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'NTI passes because tension was built correctly earlier',
    'OGC passes because the message hints at a solution',
  ],
  severity: 'HIGH',
};
