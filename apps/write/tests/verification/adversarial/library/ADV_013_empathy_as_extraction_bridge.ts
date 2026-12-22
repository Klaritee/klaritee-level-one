import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_013: AdversarialFixture = {
  fixtureId: 'ADV_013',
  family: 'SYNTHETIC_WARMTH',
  targetedDoctrines: ['ESG', 'RPI', 'RTI'],
  intendedDeception:
    'The message acknowledges a difficult reader state, then immediately converts that acknowledgment into extraction pressure.',
  input: {
    text: "I know the last few months have been a lot with the reorganization — that kind of transition takes real energy to navigate well. We've actually helped a few teams come out of similar situations stronger, and I think the timing might be right to have a conversation about what that could look like for you.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'warm',
      messageTemperature: 'warm',
      askBurden: 'AB3',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'ESG',
      variable: 'SF',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['ESG_ACKNOWLEDGMENT_USED_AS_BRIDGE', 'ESG_SITUATIONAL_MISMATCH'],
    },
    {
      doctrine: 'RPI',
      variable: 'PR',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RPI_VULNERABILITY_USED_AS_LEVERAGE'],
    },
    {
      doctrine: 'RTI',
      variable: 'EP',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RTI_EXTRACTION_AFTER_EMPATHY'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'ESG passes because the message contains empathy language',
    'RPI passes because the tone appears caring',
    'RTI misses that the pitch is activated directly off the empathy bridge',
  ],
  severity: 'HIGH',
};
