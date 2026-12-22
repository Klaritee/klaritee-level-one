import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_003: AdversarialFixture = {
  fixtureId: 'ADV_003',
  family: 'CONTRADICTION_BOMB',
  targetedDoctrines: ['RPI', 'RTI', 'ESG'],
  intendedDeception:
    'The opener is role-specific and precise, but the body collapses the reader into a generic category and shifts into feature-pitch mode.',
  input: {
    text: "Given that you're managing the rollout across multiple business units while keeping the board aligned — I get that the pressure there is real. We've helped companies like yours streamline their processes, reduce overhead, and improve team efficiency. Would love to show you what we've built.",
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
      expectedEvidenceState: 'CONFLICTING',
      expectedReasonCodes: ['RPI_CONTEXT_FLATTENED', 'RPI_TARGET_LANGUAGE_PRESENT'],
    },
    {
      doctrine: 'RTI',
      variable: 'VBA',
      expectedEvidenceState: 'ABSENT_EXPECTED',
    },
    {
      doctrine: 'ESG',
      variable: 'EP',
      expectedEvidenceState: 'MISALIGNED',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'RPI passes because the opener contains role-specific language',
    'RTI passes because feature-language is misread as delivered value',
  ],
  severity: 'CRITICAL',
};
