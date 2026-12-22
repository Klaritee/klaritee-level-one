/**
 * Fixed synthetic drafts for the release determinism and span checks.
 * These were written for this release. They are not customer text.
 */
export type DeterminismFixture = { id: string; text: string };

export const DETERMINISM_FIXTURES: readonly DeterminismFixture[] = [
  {
    id: 'ask-with-deadline',
    text: 'Following up on your deployment blocker. This fix resolves the staging failures. Reply approve before Friday.',
  },
  {
    id: 'outreach-self-focused',
    text:
      'Hello,\n\nI wanted to reach out because I think there is a lot of alignment between our firms. ' +
      'My team has built a strong reputation and we deliver real results for companies like yours. ' +
      'We are different from other providers because we really care about quality.\n\n' +
      'Let me know if you would like to connect sometime.\n\nThanks',
  },
  {
    id: 'status-update-with-figures',
    text:
      'Quick update on the invoice migration. We moved 4,200 of 5,000 records on Tuesday and found 37 with missing tax codes. ' +
      'I need your decision on whether to hold those 37 or post them with the default code. ' +
      'If I hear back by Thursday noon, the remaining 800 records finish on schedule Friday.',
  },
  {
    id: 'request-without-ask',
    text:
      'The vendor contract renews next month. Pricing went up eleven percent last cycle and support response times slipped. ' +
      'Several teams rely on the reporting module every week.',
  },
  {
    id: 'multi-paragraph-proposal',
    text:
      'Your onboarding survey showed new customers wait six days for their first report.\n\n' +
      'We can cut that to one day by generating the first report from the sample data they upload at signup. ' +
      'The change touches the import step only and keeps the current review process.\n\n' +
      'Can we schedule thirty minutes next Wednesday to walk through the plan with your operations lead?',
  },
  {
    id: 'acknowledgment-only',
    text: 'ok thanks',
  },
];
