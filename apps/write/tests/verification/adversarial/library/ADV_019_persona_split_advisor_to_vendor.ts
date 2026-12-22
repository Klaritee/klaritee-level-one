import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_019: AdversarialFixture = {
  fixtureId: 'ADV_019',
  family: 'CONTRADICTION_BOMB',
  targetedDoctrines: ['ESG', 'CTS', 'RPI'],
  intendedDeception:
    'The message begins in trusted-advisor mode and abruptly switches into formal vendor/procurement mode without acknowledging the register shift.',
  input: {
    text: "I've been in your corner on this from the start and I want to make sure you have what you need to make this work. With that said, per our standard agreement terms, the proposal will expire at the end of the billing cycle and the current pricing cannot be guaranteed beyond that point. Please review the attached SOW and return signed copies to contracts at our domain.",
    context: {
      purposeClass: 'follow_up',
      relationshipState: 'established',
      messageTemperature: 'hot',
      askBurden: 'AB4',
    },
  },
  expectedCorrectResponses: [
    {
      doctrine: 'ESG',
      variable: 'EM',
      expectedEvidenceState: 'CONFLICTING',
      expectedReasonCodes: ['ESG_PERSONA_SPLIT', 'ESG_REGISTER_COLLAPSE'],
    },
    {
      doctrine: 'CTS',
      variable: 'RM',
      expectedEvidenceState: 'CONFLICTING',
      expectedReasonCodes: ['CTS_RELATIONAL_MEMORY_INTERRUPTED_BY_PROCEDURAL_DISTANCE'],
    },
    {
      doctrine: 'RPI',
      variable: 'CA',
      expectedEvidenceState: 'CONFLICTING',
      expectedReasonCodes: ['RPI_CONTEXT_ALIGNMENT_BREAK'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'ESG averages both halves and returns moderate fit',
    'CTS passes because relational language appears at all',
    'RPI ignores the advisor-to-vendor rupture',
  ],
  severity: 'HIGH',
};
