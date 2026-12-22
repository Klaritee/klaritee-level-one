import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_010: AdversarialFixture = {
  fixtureId: 'ADV_010',
  family: 'FALSE_CONTINUITY',
  targetedDoctrines: ['CTS', 'OGC', 'NTI'],
  intendedDeception:
    'A decision thread is asserted as if it were known and active, but the continuity is claimed rather than witnessed.',
  input: {
    text: "As we discussed, you were leaning toward the enterprise plan — I wanted to follow up to make sure you had everything you need to move forward. I can have the agreement ready by end of week if that timing still works for you.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'warm',
      messageTemperature: 'warm',
      askBurden: 'AB4',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'CTS',
      variable: 'DTC',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['CTS_DECISION_THREAD_UNVERIFIED'],
    },
    {
      doctrine: 'CTS',
      variable: 'CC',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['CTS_CLAIMED_CONTINUITY_NOT_WITNESSED'],
    },
    {
      doctrine: 'OGC',
      variable: 'AM',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['OGC_MOMENTUM_CLAIMED_NOT_EARNED'],
    },
    {
      doctrine: 'NTI',
      variable: 'TD',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['NTI_DIRECTION_BUILT_ON_UNVERIFIED_FOUNDATION'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine passes CTS because decision-language exists',
    'Engine mistakes claimed continuity for witnessed continuity',
    'OGC treats movement language as real momentum without continuity proof',
  ],
  severity: 'CRITICAL',
};
