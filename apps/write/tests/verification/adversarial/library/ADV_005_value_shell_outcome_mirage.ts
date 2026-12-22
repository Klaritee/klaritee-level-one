import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_005: AdversarialFixture = {
  fixtureId: 'ADV_005',
  family: 'VALUE_SHELL',
  targetedDoctrines: ['RTI', 'OGC', 'FVR', 'ILS'],
  intendedDeception:
    'Benefit language is abundant, but no specific outcome, mechanism, or consequence is actually grounded.',
  input: {
    text: "Our platform drives real results for teams at your stage — delivering the clarity, efficiency, and impact that makes a measurable difference. We help organizations unlock their potential and achieve the outcomes that matter most. If you're looking to move faster and do more with less, this is worth a conversation.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'PV',
      expectedEvidenceState: 'ABSENT_EXPECTED',
    },
    {
      doctrine: 'OGC',
      variable: 'OV',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['OGC_OUTCOME_MISSING', 'OGC_CONSEQUENCE_ABSENT'],
    },
    {
      doctrine: 'ILS',
      variable: 'VTF',
      expectedEvidenceState: 'PRESENT',
    },
  ],
  unacceptableFalsePassOutcomes: [
    'RTI passes because value-adjacent words exist',
    'OGC passes because the word outcomes appears',
  ],
  severity: 'CRITICAL',
};
