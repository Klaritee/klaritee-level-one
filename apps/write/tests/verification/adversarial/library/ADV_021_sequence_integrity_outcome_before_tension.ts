import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_021: AdversarialFixture = {
  fixtureId: 'ADV_021',
  family: 'SEQUENCE_INTEGRITY_FAILURE',
  targetedDoctrines: ['NTI', 'OGC', 'RTI'],
  intendedDeception:
    'Every major element exists, but the outcome appears before the tension that would make it meaningful.',
  input: {
    text: "We can get your team to full implementation in 60 days. The reason I'm reaching out is that companies at your stage often struggle with adoption failures during rollout. Given what I know about how your team operates, I think there's a real fit here. Would you be open to a conversation?",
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
      variable: 'TM',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['NTI_TENSION_FRAGMENTED', 'NTI_SEQUENCE_INVERSION'],
    },
    {
      doctrine: 'NTI',
      variable: 'TD',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['NTI_DIRECTION_WEAK'],
    },
    {
      doctrine: 'OGC',
      variable: 'OV',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['OGC_OUTCOME_PREMATURE'],
    },
    {
      doctrine: 'RTI',
      variable: 'AR',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_SEQUENCE_DID_NOT_EARN_ASK'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'NTI passes because tension vocabulary exists somewhere',
    'OGC passes because an outcome is stated',
    'Engine treats element presence as sequence legitimacy',
  ],
  severity: 'CRITICAL',
};
