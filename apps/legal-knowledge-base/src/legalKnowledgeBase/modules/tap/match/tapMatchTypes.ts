import type { TapReferenceResult } from '../query/tapQueryTypes.js';

export interface TapMatchInput {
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

export interface TapClauseAnalysis {
  normalizedText: string;
  inputHash: string;
  normalizedInputHash: string;
  fingerprint: TapClauseFingerprint;
  anchorTerms: string[];
  modalTerms: string[];
  negationTerms: string[];
  monetaryTerms: string[];
  timeTerms: string[];
  obligationTerms: string[];
  exceptionTerms: string[];
  partyReferenceTerms: string[];
}

export interface TapClauseFingerprint {
  hash: string;
  tokenCount: number;
  sentenceCount: number;
  tokens: string[];
  uniqueTokens: string[];
  modalTerms: string[];
  negationTerms: string[];
  monetaryTerms: string[];
  timeTerms: string[];
  obligationTerms: string[];
  exceptionTerms: string[];
  partyReferenceTerms: string[];
  hasMonetaryTerm: boolean;
  hasTimeTerm: boolean;
  hasExceptionTerm: boolean;
}

export type TapMatchIssueCode =
  | 'EMPTY_INPUT_TEXT'
  | 'INVALID_LIMIT'
  | 'UNKNOWN_PRIMITIVE_ID'
  | 'UNKNOWN_CATEGORY_ID'
  | 'UNKNOWN_CONTRACT_ID'
  | 'NO_CANDIDATE_PRIMITIVES_INFERRED'
  | 'NO_CANDIDATE_REFERENCES_FOUND'
  | 'CANDIDATE_REFERENCE_MISSING_FINGERPRINT'
  | 'REFERENCE_LOADING_ISSUE'
  | 'EXCLUSION_ANCHOR_PRESENT';

export interface TapMatchIssue {
  code: TapMatchIssueCode;
  message: string;
  key?: string;
  referenceId?: string;
}

export type TapMatchStatus = 'strong_match' | 'partial_match' | 'weak_match' | 'no_match';

export interface TapReferenceMatch {
  tapReferenceId: string;
  tapContractId: string;
  tapCategoryId: string;
  mappedPrimitiveIds: string[];
  matchStatus: TapMatchStatus;
  scores: {
    anchorCoverage: number;
    tokenOverlap: number;
    structuralDistance: number;
    primitiveCoverage: number;
    combinedScore: number;
  };
  presentAnchors: string[];
  missingAnchors: string[];
  conflictingAnchors: string[];
  referencePointer: { referenceId: string; contractId?: string; categoryId?: string; sourceFile?: string };
  referenceCitation?: string;
  referenceClause?: string;
  sourceAgreement?: string;
  sourceLocation?: string;
  nearbyContext?: {
    before: string;
    after: string;
  };
  fingerprint?: string;
}

export interface TapCandidateSelection {
  primitiveIds: string[];
  categoryIds: string[];
  anchorTerms: string[];
  candidateReferenceCount: number;
  references: TapReferenceResult[];
  issues: TapMatchIssue[];
}

export interface TapMatchResult {
  engine: 'legal_knowledge_base';
  module: 'tap';
  operation: 'match';
  deterministic: true;
  matchId: string;
  runtimeImportId: string;
  input: { inputHash: string; normalizedInputHash: string; textLength: number };
  candidateSelection: { primitiveIds: string[]; categoryIds: string[]; anchorTerms: string[]; candidateReferenceCount: number };
  matches: TapReferenceMatch[];
  issues: TapMatchIssue[];
  proof: { runtimeManifestHash: string; queryHash: string; resultHash: string };
}
