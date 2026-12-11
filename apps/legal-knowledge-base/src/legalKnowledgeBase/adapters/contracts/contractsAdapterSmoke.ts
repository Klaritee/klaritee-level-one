import { buildContractsLegalBaseline } from './contractsLegalBaselineAdapter.js';
import type { ContractsLegalBaselineInput } from './contractsAdapterTypes.js';

function assertOk(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

console.log('CONTRACTS_ADAPTER_SMOKE_START');

const fixture: ContractsLegalBaselineInput = {
  runId: 'contracts-adapter-smoke-run',
  inputHash: 'fixture-contract-input-hash',
  contractType: 'msa',
  jurisdiction: 'NY',
  clauses: [
    {
      clauseId: 'clause-lol-1',
      heading: 'Limitation of Liability',
      text: 'Except for excluded claims, each party\'s aggregate liability under this Agreement shall not exceed the fees paid in the twelve months preceding the claim.',
      sourceSpan: { start: 10, end: 156, text: 'Except for excluded claims, each party\'s aggregate liability under this Agreement shall not exceed the fees paid in the twelve months preceding the claim.' }
    },
    {
      clauseId: 'clause-law-1',
      heading: 'Governing Law',
      text: 'This Agreement shall be governed by and construed in accordance with the laws of the State of New York.',
      sourceSpan: { start: 200, end: 296, text: 'This Agreement shall be governed by and construed in accordance with the laws of the State of New York.' }
    },
    {
      clauseId: 'clause-empty-1',
      heading: 'Invalid Empty Clause',
      text: '   ',
      sourceSpan: { start: 300, end: 299, text: '' }
    }
  ],
  findings: [
    {
      code: 'indemnification',
      severity: 'medium',
      why: 'Fixture only; adapter must not emit severity-bearing findings.',
      occurrences: [
        {
          id: 'finding-occurrence-indemnity-1',
          start: 400,
          end: 493,
          text: 'Supplier shall indemnify, defend, and hold Customer harmless from third-party claims.'
        }
      ]
    }
  ]
};

const result = await buildContractsLegalBaseline(fixture);

assertOk(result.engine === 'legal_knowledge_base' && result.adapter === 'contracts', 'Expected contracts adapter legal baseline result.');
assertOk(!('findings' in result), 'Legal baseline result must stay separate from contract findings.');
assertOk(result.targetsProcessed > 0, 'Expected valid targets to be processed.');
assertOk(result.matches.some((match) => match.targetType === 'clause' && match.clauseId === 'clause-lol-1'), 'Expected limitation of liability clause match.');
console.log('CONTRACTS_ADAPTER_CLAUSE_OK');
assertOk(result.matches.some((match) => match.targetType === 'finding_occurrence' && match.findingCode === 'indemnification'), 'Expected finding occurrence match.');
console.log('CONTRACTS_ADAPTER_FINDING_OK');
assertOk(result.issues.some((issue) => issue.code === 'EMPTY_CLAUSE_TEXT') && result.issues.some((issue) => issue.code === 'INVALID_SOURCE_SPAN'), 'Expected invalid target issues.');
console.log('CONTRACTS_ADAPTER_ISSUE_OK');
assertOk(Boolean(result.proof.adapterInputHash) && Boolean(result.proof.adapterResultHash) && Boolean(result.baselineId), 'Expected proof hashes and baseline id.');
assertOk(!result.matches.some((match) => 'severity' in match), 'Adapter must not emit severity-bearing finding objects.');
console.log('CONTRACTS_ADAPTER_PROOF_OK');

console.log('CONTRACTS_ADAPTER_SMOKE_DONE');
