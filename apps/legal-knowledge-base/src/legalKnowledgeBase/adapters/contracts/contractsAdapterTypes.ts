import type { LegalKnowledgeBaseIssue, LegalKnowledgeBaseMatchInput } from '../../core/legalKnowledgeBaseTypes.js';
import type { TapReferenceMatch } from '../../modules/tap/match/tapMatchTypes.js';

export type ContractSourceSpan = {
  start: number;
  end: number;
  text: string;
};

export type ContractFindingOccurrence = {
  id: string;
  start: number;
  end: number;
  text: string;
};

export type ContractFindingLike = {
  code: string;
  reasonCode?: string;
  severity?: string;
  contractCategory?: string;
  why?: string;
  evidence?: string[];
  tags?: string[];
  occurrences?: ContractFindingOccurrence[];
};

export type ContractClauseLike = {
  clauseId: string;
  sectionId?: string;
  heading?: string | null;
  text: string;
  normalizedText?: string;
  sourceSpan?: ContractSourceSpan;
  primitiveIds?: string[];
};

export type ContractsLegalBaselineInput = {
  runId: string;
  inputHash?: string;
  contractType?: string;
  jurisdiction?: string;
  clauses?: ContractClauseLike[];
  findings?: ContractFindingLike[];
  runtimeRoot?: string;
  options?: {
    includeReferenceText?: boolean;
    includeFingerprint?: boolean;
    limitPerTarget?: number;
    totalLimit?: number;
  };
};

export type ContractsLegalBaselineIssueCode =
  | 'MISSING_RUN_ID'
  | 'NO_TARGETS'
  | 'EMPTY_CLAUSE_TEXT'
  | 'EMPTY_FINDING_OCCURRENCE_TEXT'
  | 'INVALID_SOURCE_SPAN'
  | 'LKB_ROUTED_ISSUE'
  | 'MATCH_ENGINE_ISSUE';

export type ContractsLegalBaselineIssue = {
  code: ContractsLegalBaselineIssueCode;
  message: string;
  targetType?: 'clause' | 'finding_occurrence';
  targetId?: string;
  clauseId?: string;
  findingCode?: string;
  routedIssue?: LegalKnowledgeBaseIssue | unknown;
  matchIssue?: unknown;
};

export type ContractsLegalBaselineMatch = {
  targetType: 'clause' | 'finding_occurrence';
  targetId: string;
  findingCode?: string;
  clauseId?: string;
  sourceSpan?: ContractSourceSpan;
  lkbMatchId: string;
  matchedPrimitiveIds: string[];
  candidateReferenceCount: number;
  topMatches: TapReferenceMatch[];
  issues: ContractsLegalBaselineIssue[];
  proof: {
    targetInputHash: string;
    routerInputHash: string;
    routerResultHash: string;
    moduleResultHash?: string;
  };
};

export type ContractsLegalBaselineResult = {
  engine: 'legal_knowledge_base';
  adapter: 'contracts';
  deterministic: true;
  runId: string;
  inputHash?: string;
  baselineId: string;
  targetsProcessed: number;
  matches: ContractsLegalBaselineMatch[];
  issues: ContractsLegalBaselineIssue[];
  proof: {
    adapterInputHash: string;
    adapterResultHash: string;
    routedEngine: 'legal_knowledge_base';
    module: 'tap';
  };
};

export type ContractsLkbTarget = {
  targetType: 'clause' | 'finding_occurrence';
  targetId: string;
  findingCode?: string;
  clauseId?: string;
  text: string;
  sourceSpan?: ContractSourceSpan;
  lkbInput: LegalKnowledgeBaseMatchInput;
};
