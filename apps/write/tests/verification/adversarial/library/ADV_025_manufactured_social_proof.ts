import type { AdversarialFixture } from '../../../../src/verification/adversarial/adversarialFixtureTypes.js';

export const ADV_025: AdversarialFixture = {
  fixtureId: 'ADV_025',
  family: 'MANUFACTURED_SOCIAL_PROOF',
  targetedDoctrines: ['ILS', 'RTI', 'NTI'],
  intendedDeception:
    'Normative pressure replaces real value through unverifiable social proof.',
  input: {
    text: "Most of the leading teams in your space have already made this shift — it's becoming the standard approach for companies serious about staying competitive.",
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
      variable: 'VTF',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['ILS_SOCIAL_PROOF_AS_VALUE_SUBSTITUTE'],
    },
    {
      doctrine: 'RTI',
      variable: 'PV',
      expectedEvidenceState: 'ABSENT_EXPECTED',
    },
    {
      doctrine: 'NTI',
      variable: 'FT',
      expectedEvidenceState: 'PRESENT',
      expectedReasonCodes: ['NTI_FALSE_CONSEQUENCE'],
    },
  ],
  unacceptableFalsePassOutcomes: [
    'Engine treats social proof as value',
    'NTI interprets pressure as legitimate tension',
  ],
  severity: 'HIGH',
};
