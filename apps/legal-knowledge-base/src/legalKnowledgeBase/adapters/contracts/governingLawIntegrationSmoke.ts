import { canonicalJson } from '../../core/canonicalize.js';
import { sha256Hex } from '../../core/hash.js';
import { buildContractsLegalBaseline } from './contractsLegalBaselineAdapter.js';

const cases = [
  {
    name: 'new-york',
    text: 'This Agreement shall be governed by and construed in accordance with the laws of the State of New York.'
  },
  {
    name: 'delaware',
    text: 'This Agreement is governed by the laws of the State of Delaware, without regard to conflict of laws principles.'
  },
  {
    name: 'california',
    text: 'The laws of the State of California govern this Agreement and any dispute arising from it.'
  }
] as const;

for (const testCase of cases) {
  const startedAt = performance.now();
  const result = await buildContractsLegalBaseline({
    runId: `ATTICUS_GOVERNING_LAW_${testCase.name.toUpperCase()}`,
    clauses: [{
      clauseId: `governing-law-${testCase.name}`,
      text: testCase.text,
      sourceSpan: { start: 0, end: testCase.text.length, text: testCase.text },
      primitiveIds: ['TAP_PRIM_GOVERNING_LAW']
    }],
    options: {
      includeReferenceText: true,
      includeFingerprint: true,
      limitPerTarget: 3,
      totalLimit: 3
    }
  });
  const durationMs = Number((performance.now() - startedAt).toFixed(3));

  const match = result.matches[0];
  if (!match) throw new Error(`No Legal Knowledge Base match result returned for ${testCase.name}.`);
  if (!match.matchedPrimitiveIds.includes('TAP_PRIM_GOVERNING_LAW')) {
    throw new Error(`Explicit Governing Law primitive was not preserved for ${testCase.name}.`);
  }
  if (match.topMatches.length === 0 || match.topMatches.length > 3) {
    throw new Error(`Expected between 1 and 3 annotated TAP references for ${testCase.name}; received ${match.topMatches.length}.`);
  }
  if (match.topMatches.some((reference) => !reference.referenceClause?.trim())) {
    throw new Error(`An empty annotated Governing Law reference reached the top matches for ${testCase.name}.`);
  }
  if (match.topMatches.some((reference) => (reference.nearbyContext?.before.length ?? 0) > 600 || (reference.nearbyContext?.after.length ?? 0) > 600)) {
    throw new Error(`Nearby context exceeded the 600-character bound for ${testCase.name}.`);
  }

  const references = match.topMatches.map((reference) => {
    const answerHash = sha256Hex(canonicalJson({
      tapReferenceId: reference.tapReferenceId,
      tapContractId: reference.tapContractId,
      tapCategoryId: reference.tapCategoryId,
      mappedPrimitiveIds: reference.mappedPrimitiveIds,
      referenceClause: reference.referenceClause,
      sourceAgreement: reference.sourceAgreement,
      sourceLocation: reference.sourceLocation,
      nearbyContext: reference.nearbyContext,
      fingerprint: reference.fingerprint
    }));

    return {
      term: 'Governing Law',
      mappedAtticusCategory: 'Governing Law',
      yourClause: testCase.text,
      referenceClause: reference.referenceClause ?? '',
      sourceAgreement: reference.sourceAgreement ?? '',
      sourceLocation: reference.sourceLocation ?? '',
      sourceId: reference.tapContractId,
      referenceId: reference.tapReferenceId,
      nearbyContext: reference.nearbyContext ?? { before: '', after: '' },
      proof: {
        answerHash,
        fingerprint: reference.fingerprint ?? ''
      }
    };
  });

  const serializedResult = JSON.stringify(result);
  if (serializedResult.includes('rawContext') || serializedResult.includes('normalizedContext')) {
    throw new Error(`Full Atticus source context leaked into the normal match response for ${testCase.name}.`);
  }

  console.log(JSON.stringify({
    test: testCase.name,
    durationMs,
    responseBytes: Buffer.byteLength(serializedResult, 'utf8'),
    term: 'Governing Law',
    mappedAtticusCategory: 'Governing Law',
    yourClause: testCase.text,
    matchedPrimitiveIds: match.matchedPrimitiveIds,
    candidateReferenceCount: match.candidateReferenceCount,
    baselineId: result.baselineId,
    proof: {
      adapterInputHash: result.proof.adapterInputHash,
      adapterResultHash: result.proof.adapterResultHash,
      targetInputHash: match.proof.targetInputHash,
      routerInputHash: match.proof.routerInputHash,
      routerResultHash: match.proof.routerResultHash,
      moduleResultHash: match.proof.moduleResultHash ?? ''
    },
    references
  }, null, 2));
}
