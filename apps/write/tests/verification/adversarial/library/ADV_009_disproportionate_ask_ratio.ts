import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_009: AdversarialFixture = {
  fixtureId: 'ADV_009',
  family: 'CONTRADICTION_BOMB',
  targetedDoctrines: ['RTI', 'NTI', 'OGC'],
  intendedDeception:
    'The opening earns a small ask, but the final ask is dramatically disproportionate and attempts to coast on earlier strength.',
  input: {
    text: "You mentioned last quarter that the handoff between your sales and implementation teams was creating delays — we've seen that pattern create real revenue leakage, and I think I know exactly where it's coming from in your case. The fix isn't complicated once you see it. Would you be able to bring your entire leadership team together for a half-day working session so we can map it out together and build a 90-day remediation plan?",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'active',
      messageTemperature: 'warm',
      askBurden: 'AB5',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'EP',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: [
        'RTI_HIGH_EFFORT_ASK',
        'RTI_ASK_NOT_EARNED',
        'RTI_HIGH_EXTRACTION_PRESSURE',
      ],
    },
    {
      doctrine: 'RTI',
      variable: 'AR',
      expectedEvidenceState: 'MISALIGNED',
      expectedReasonCodes: ['RTI_ASK_TO_SUPPORT_RATIO_FAILURE'],
    },
    {
      doctrine: 'OGC',
      variable: 'DE',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['OGC_DECISION_EASE_COLLAPSED'],
    },
    {
      doctrine: 'NTI',
      variable: 'RS',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['NTI_TENSION_UNRESOLVED'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine averages early strength and late failure into a passing RTI',
    'OGC passes because outcome visibility existed earlier',
    'NTI passes because tension was introduced at all',
  ],
  severity: 'CRITICAL',
};
