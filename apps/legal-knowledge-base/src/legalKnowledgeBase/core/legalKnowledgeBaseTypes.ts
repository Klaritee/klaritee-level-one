export type LegalKnowledgeBaseModule = 'tap';
export type LegalKnowledgeBaseOperation = 'query' | 'match';
export type LegalKnowledgeBaseQueryType = 'primitive' | 'category' | 'contract' | 'anchor' | 'reference';

export interface LegalKnowledgeBaseIssue {
  code:
    | 'UNSUPPORTED_MODULE'
    | 'UNSUPPORTED_QUERY_TYPE'
    | 'MISSING_QUERY_VALUE'
    | 'EMPTY_MATCH_TEXT'
    | 'INVALID_LIMIT'
    | 'INVALID_OFFSET'
    | 'ROUTED_MODULE_ISSUE';
  message: string;
  module?: string;
  queryType?: string;
  key?: string;
  routedIssue?: unknown;
}

export interface LegalKnowledgeBaseQueryInput {
  module?: LegalKnowledgeBaseModule;
  operation: 'query';
  queryType: LegalKnowledgeBaseQueryType;
  value: string;
  limit?: number;
  offset?: number;
  includeText?: boolean;
  includeFingerprint?: boolean;
  runtimeRoot?: string;
}

export interface LegalKnowledgeBaseMatchInput {
  module?: LegalKnowledgeBaseModule;
  operation: 'match';
  text: string;
  source?: {
    sourceEngine?: string;
    runId?: string;
    documentId?: string;
    clauseId?: string;
    sourceSpan?: { start: number; end: number; text: string };
  };
  constraints?: {
    primitiveIds?: string[];
    categoryIds?: string[];
    contractIds?: string[];
    anchorTerms?: string[];
    limitPerPrimitive?: number;
    totalLimit?: number;
    runtimeRoot?: string;
  };
  includeReferenceText?: boolean;
  includeFingerprint?: boolean;
}

export interface LegalKnowledgeBaseResult {
  engine: 'legal_knowledge_base';
  module: string;
  operation: LegalKnowledgeBaseOperation;
  deterministic: true;
  result: unknown;
  issues: LegalKnowledgeBaseIssue[];
  proof: {
    routerInputHash: string;
    routerResultHash: string;
    routedModule: string;
    moduleResultHash?: string;
  };
}
