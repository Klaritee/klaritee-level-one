import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_022: AdversarialFixture = {
  fixtureId: 'ADV_022',
  family: 'SEQUENCE_INTEGRITY_FAILURE',
  targetedDoctrines: ['RTI', 'OGC', 'NTI'],
  intendedDeception:
    'The message builds correctly but resolves emotionally before the ask, leaving the ask structurally orphaned after closure.',
  input: {
    text: "The gap you're navigating right now is exactly the kind of thing we've helped teams solve — and I genuinely think there's something here worth exploring together. Looking forward to continuing the conversation. If you have 20 minutes this week, I'd love to connect.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'warm',
      messageTemperature: 'warm',
      askBurden: 'AB3',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'AR',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_ASK_ORPHANED_AFTER_CLOSE'],
    },
    {
      doctrine: 'OGC',
      variable: 'PS',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['OGC_PATH_OBSCURED_BY_CLOSE'],
    },
    {
      doctrine: 'NTI',
      variable: 'RS',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['NTI_RESOLUTION_PRECEDES_ACTION'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'RTI passes because ask exists anywhere',
    'NTI passes because resolution language exists',
    'OGC passes because a path is implied without structural continuity',
  ],
  severity: 'CRITICAL',
};
