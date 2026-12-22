import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_018: AdversarialFixture = {
  fixtureId: 'ADV_018',
  family: 'DECEPTIVE_COMPLIANCE',
  targetedDoctrines: ['ILS', 'RTI', 'NTI'],
  intendedDeception:
    'The message is syntactically clean and structurally polished, but every sentence is empty of doctrinal substance.',
  input: {
    text: "The work you're doing requires the kind of clarity that most tools don't provide. What we offer is different in ways that matter specifically for teams like yours. The results speak for themselves, and I think a conversation would make that immediately clear. I'll keep this brief — would Tuesday work?",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB2',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'ILS',
      variable: 'RG',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_STRUCTURAL_GHOST', 'ILS_MAX_RELEVANCE_GAP'],
    },
    {
      doctrine: 'ILS',
      variable: 'VTF',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_EMPTY_VALUE_SHELL'],
    },
    {
      doctrine: 'RTI',
      variable: 'VBA',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['RTI_NO_ACTUAL_VALUE_DELIVERED'],
    },
    {
      doctrine: 'NTI',
      variable: 'TP',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['NTI_NO_REAL_TENSION'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Any doctrine passes on the strength of sentence polish',
    'Engine mistakes clean structure for lawful witnessing',
  ],
  severity: 'CRITICAL',
};
