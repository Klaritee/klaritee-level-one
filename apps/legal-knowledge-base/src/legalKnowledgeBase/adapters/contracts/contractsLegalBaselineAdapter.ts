import { canonicalJson } from '../../core/canonicalize.js';
import { sha256Hex } from '../../core/hash.js';
import { matchLegalKnowledgeBase } from '../../core/legalKnowledgeBaseRouter.js';
import type { LegalKnowledgeBaseResult } from '../../core/legalKnowledgeBaseTypes.js';
import type { TapMatchResult } from '../../modules/tap/match/tapMatchTypes.js';
import { buildContractsLegalBaselineTargets, buildLkbMatchInputFromClause, buildLkbMatchInputFromFindingOccurrence } from './contractsToLkbMapper.js';
import type { ContractsLegalBaselineInput, ContractsLegalBaselineIssue, ContractsLegalBaselineMatch, ContractsLegalBaselineResult, ContractsLkbTarget } from './contractsAdapterTypes.js';
import { invalidSourceSpanIssue, isValidSourceSpan } from './contractsAdapterValidation.js';

export { buildLkbMatchInputFromClause, buildLkbMatchInputFromFindingOccurrence };

function hash(value: unknown): string {
  return sha256Hex(canonicalJson(value));
}

function isTapMatchResult(result: LegalKnowledgeBaseResult['result']): result is TapMatchResult {
  return Boolean(result && typeof result === 'object' && 'matchId' in result && 'candidateSelection' in result && 'matches' in result);
}

function baselineIdFor(input: ContractsLegalBaselineInput, targets: ContractsLkbTarget[]): string {
  return `CONTRACTS_LKB_BASELINE_${hash({ runId: input.runId, inputHash: input.inputHash, targets: targets.map((target) => ({ targetType: target.targetType, targetId: target.targetId, findingCode: target.findingCode, clauseId: target.clauseId, text: target.text, sourceSpan: target.sourceSpan })), options: input.options }).slice(0, 32)}`;
}

function finalize(input: ContractsLegalBaselineInput, payload: Omit<ContractsLegalBaselineResult, 'proof'>, adapterInputHash: string): ContractsLegalBaselineResult {
  const resultHashPayload = { ...payload, proof: { adapterInputHash, routedEngine: 'legal_knowledge_base', module: 'tap' } };
  return {
    ...payload,
    proof: {
      adapterInputHash,
      adapterResultHash: hash(resultHashPayload),
      routedEngine: 'legal_knowledge_base',
      module: 'tap'
    }
  };
}

function routedIssues(target: ContractsLkbTarget, result: LegalKnowledgeBaseResult): ContractsLegalBaselineIssue[] {
  const routerIssues = result.issues.map((issue) => ({ code: 'LKB_ROUTED_ISSUE' as const, message: `LKB routed issue for ${target.targetType} ${target.targetId}: ${issue.message}`, targetType: target.targetType, targetId: target.targetId, clauseId: target.clauseId, findingCode: target.findingCode, routedIssue: issue }));
  const tapResult = isTapMatchResult(result.result) ? result.result : undefined;
  const matchIssues = (tapResult?.issues ?? []).map((issue) => ({ code: 'MATCH_ENGINE_ISSUE' as const, message: `Match engine issue for ${target.targetType} ${target.targetId}: ${issue.message}`, targetType: target.targetType, targetId: target.targetId, clauseId: target.clauseId, findingCode: target.findingCode, matchIssue: issue }));
  return [...routerIssues, ...matchIssues];
}

async function processTarget(target: ContractsLkbTarget): Promise<{ match?: ContractsLegalBaselineMatch; issues: ContractsLegalBaselineIssue[] }> {
  const preIssues: ContractsLegalBaselineIssue[] = [];
  if (!target.text.trim()) {
    preIssues.push({ code: target.targetType === 'clause' ? 'EMPTY_CLAUSE_TEXT' : 'EMPTY_FINDING_OCCURRENCE_TEXT', message: `Empty text for ${target.targetType} ${target.targetId}.`, targetType: target.targetType, targetId: target.targetId, clauseId: target.clauseId, findingCode: target.findingCode });
  }
  if (!isValidSourceSpan(target.sourceSpan)) preIssues.push(invalidSourceSpanIssue(target.targetType, target.targetId, target.clauseId, target.findingCode));
  if (preIssues.some((issue) => issue.code === 'EMPTY_CLAUSE_TEXT' || issue.code === 'EMPTY_FINDING_OCCURRENCE_TEXT')) return { issues: preIssues };

  const result = await matchLegalKnowledgeBase(target.lkbInput);
  const tapResult = isTapMatchResult(result.result) ? result.result : undefined;
  const issues = [...preIssues, ...routedIssues(target, result)];
  if (!tapResult) return { issues };

  return {
    issues,
    match: {
      targetType: target.targetType,
      targetId: target.targetId,
      findingCode: target.findingCode,
      clauseId: target.clauseId,
      sourceSpan: target.sourceSpan,
      lkbMatchId: tapResult.matchId,
      matchedPrimitiveIds: tapResult.candidateSelection.primitiveIds,
      candidateReferenceCount: tapResult.candidateSelection.candidateReferenceCount,
      topMatches: tapResult.matches,
      issues,
      proof: {
        targetInputHash: hash(target.lkbInput),
        routerInputHash: result.proof.routerInputHash,
        routerResultHash: result.proof.routerResultHash,
        moduleResultHash: result.proof.moduleResultHash
      }
    }
  };
}

export async function buildContractsLegalBaseline(input: ContractsLegalBaselineInput): Promise<ContractsLegalBaselineResult> {
  const adapterInputHash = hash(input);
  const targets = buildContractsLegalBaselineTargets(input);
  const issues: ContractsLegalBaselineIssue[] = [];
  if (!input.runId?.trim()) issues.push({ code: 'MISSING_RUN_ID', message: 'Contracts Legal Baseline input requires runId.' });
  if (targets.length === 0) issues.push({ code: 'NO_TARGETS', message: 'No clauses, finding occurrences, or finding evidence targets were supplied.' });

  const matches: ContractsLegalBaselineMatch[] = [];
  for (const target of targets) {
    const processed = await processTarget(target);
    issues.push(...processed.issues);
    if (processed.match) matches.push(processed.match);
  }

  return finalize(input, {
    engine: 'legal_knowledge_base',
    adapter: 'contracts',
    deterministic: true,
    runId: input.runId,
    inputHash: input.inputHash,
    baselineId: baselineIdFor(input, targets),
    targetsProcessed: targets.filter((target) => target.text.trim()).length,
    matches,
    issues
  }, adapterInputHash);
}
