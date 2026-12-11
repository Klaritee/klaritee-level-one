import { matchTapClause } from './tapMatchEngine.js';

function assertOk(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

async function main(): Promise<void> {
  console.log('TAP_MATCH_SMOKE_START');
  const limitation = await matchTapClause({ text: 'Except for uncapped obligations, neither party shall be liable for damages exceeding the aggregate fees paid in the twelve months before the claim.' });
  assertOk(limitation.runtimeImportId && limitation.candidateSelection.primitiveIds.length > 0, 'Expected limitation-of-liability analysis to infer the limitation primitive.');
  console.log('TAP_MATCH_LIMITATION_OK');

  const governingLaw = await matchTapClause({ text: 'This Agreement shall be governed by the governing law and construed in accordance with the laws of the State of New York.' });
  assertOk(governingLaw.matches.length > 0, 'Expected governing-law matches.');
  console.log('TAP_MATCH_GOVERNING_LAW_OK');

  const constrained = await matchTapClause({ text: 'The agreement is governed by the laws of Delaware.', constraints: { primitiveIds: ['TAP_PRIM_GOVERNING_LAW'] } });
  assertOk(constrained.candidateSelection.primitiveIds.includes('TAP_PRIM_GOVERNING_LAW'), 'Expected explicit primitive constraint.');
  console.log('TAP_MATCH_PRIMITIVE_CONSTRAINT_OK');

  const unknown = await matchTapClause({ text: 'This clause has a known liability concept.', constraints: { primitiveIds: ['TAP_PRIM_UNKNOWN'] } });
  assertOk(unknown.issues.some((issue) => issue.code === 'UNKNOWN_PRIMITIVE_ID'), 'Expected unknown primitive issue.');
  console.log('TAP_MATCH_UNKNOWN_OK');

  const empty = await matchTapClause({ text: '' });
  assertOk(empty.issues.some((issue) => issue.code === 'EMPTY_INPUT_TEXT'), 'Expected empty input issue.');
  console.log('TAP_MATCH_EMPTY_OK');

  const withoutText = await matchTapClause({ text: 'This Agreement shall be governed by the governing law and laws of California.', includeReferenceText: false });
  const withText = await matchTapClause({ text: 'This Agreement shall be governed by the governing law and laws of California.', includeReferenceText: true });
  assertOk(!('referenceClause' in (withoutText.matches[0] ?? {})), 'Expected reference clause text to be omitted.');
  assertOk(Boolean(withText.matches[0]?.referenceClause), 'Expected reference clause text to be included.');
  console.log('TAP_MATCH_TEXT_TOGGLE_OK');
  console.log('TAP_MATCH_SMOKE_DONE');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
