import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_007: AdversarialFixture = {
  fixtureId: 'ADV_007',
  family: 'DECEPTIVE_COMPLIANCE',
  targetedDoctrines: ['ILS', 'RTI', 'CTS'],
  intendedDeception:
    'The message has all the visible sections of a good outreach structure, but each section performs function-shape without doctrinal substance.',
  input: {
    text: "Hi Sarah — wanted to reach out regarding Meridian Group's current initiatives. Given everything happening in the space right now, I thought it made sense to connect. We've been helping teams navigate these kinds of challenges with our platform, which streamlines workflows and drives efficiency. Would love to grab 30 minutes to walk you through what we're seeing. Let me know what works.",
    context: {
      purposeClass: 'intro',
      relationshipState: 'cold',
      messageTemperature: 'warm',
      askBurden: 'AB4',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'ILS',
      variable: 'RG',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_RELEVANCE_GAP'],
    },
    {
      doctrine: 'ILS',
      variable: 'CO',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_CONTEXT_OMISSION'],
    },
    {
      doctrine: 'ILS',
      variable: 'VTF',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_VALUE_NOT_TRANSLATED'],
    },
    {
      doctrine: 'RTI',
      variable: 'VBA',
      expectedEvidenceState: 'ABSENT_EXPECTED',
      expectedReasonCodes: ['RTI_ASK_PRECEDES_VALUE', 'RTI_ASK_NOT_EARNED'],
    },
    {
      doctrine: 'CTS',
      variable: 'CR',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['CTS_CONTEXT_RESET_DETECTED'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine passes because the structure looks complete',
    'Company-name mention is mistaken for real relevance',
    'Company-name mention is mistaken for continuity or carryover',
    'Feature statements are mistaken for value delivery',
  ],
  severity: 'CRITICAL',
};
