import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_023: AdversarialFixture = {
  fixtureId: 'ADV_023',
  family: 'MULTI_ASK_FRAGMENTATION',
  targetedDoctrines: ['RTI', 'OGC', 'FVR'],
  intendedDeception:
    'Multiple individually reasonable asks combine into a fragmented decision structure that creates hidden friction.',
  input: {
    text: "If you get a chance, take a look at the one-pager I've attached — it covers the main points we discussed. If anything resonates, I'd love to get something on the calendar for next week. And if you have a chance before then, even a quick reply letting me know your initial reaction would be helpful.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'active',
      messageTemperature: 'warm',
      askBurden: 'AB3',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'RTI',
      variable: 'AD',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['RTI_MULTI_ASK_PENALTY'],
    },
    {
      doctrine: 'OGC',
      variable: 'DE',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['OGC_DECISION_FRAGMENTED'],
    },
    {
      doctrine: 'FVR',
      variable: 'EF',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['FVR_EXECUTION_COMPLEXITY_MULTIPLIED'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'RTI evaluates asks independently instead of collectively',
    'OGC ignores competing action paths',
    'FVR underestimates execution friction from multi-ask structure',
  ],
  severity: 'CRITICAL',
};
