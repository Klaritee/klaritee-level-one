import type { TapReference } from '../types.js';

export interface TapRuntimeQueryOptions {
  runtimeRoot?: string;
}

export interface TapRuntimeManifest {
  categoryCount: number;
  contractCount: number;
  createdBy: string;
  deterministic: true;
  importId: string;
  primitiveCount: number;
  referenceCount: number;
  shardCount: number;
  sourceNormalizedFileHashes: Record<string, string>;
}

export interface TapReferencePointer {
  referenceId: string;
  shard?: string;
  shardFile?: string;
}

export type TapPointerIndex = Record<string, TapReferencePointer[]>;

export type TapQueryIssueCode =
  | 'UNKNOWN_PRIMITIVE_ID'
  | 'UNKNOWN_CATEGORY_ID'
  | 'UNKNOWN_CONTRACT_ID'
  | 'UNKNOWN_ANCHOR'
  | 'UNKNOWN_REFERENCE_ID'
  | 'MISSING_SHARD_FILE'
  | 'MALFORMED_POINTER'
  | 'REFERENCE_NOT_FOUND_IN_SHARD'
  | 'INVALID_LIMIT'
  | 'INVALID_OFFSET'
  | 'INVALID_MANIFEST';

export interface TapQueryIssue {
  code: TapQueryIssueCode;
  message: string;
  key?: string;
  referenceId?: string;
  shardFile?: string;
}

export interface TapQueryInput extends TapRuntimeQueryOptions {
  limit?: number;
  offset?: number;
  includeText?: boolean;
  includeFingerprint?: boolean;
}

export interface TapPrimitiveQueryInput extends TapQueryInput { primitiveId: string; }
export interface TapCategoryQueryInput extends TapQueryInput { categoryId: string; }
export interface TapContractQueryInput extends TapQueryInput { contractId: string; }
export interface TapAnchorQueryInput extends TapQueryInput { anchor: string; }
export interface TapReferenceIdQueryInput extends TapQueryInput { referenceId: string; }

export type TapReferenceResult = Partial<TapReference> & {
  tapReferenceId: string;
  referenceId: string;
  fingerprint?: string;
};

export interface TapQueryResult {
  engine: 'legal_knowledge_base';
  module: 'tap';
  queryType: string;
  queryId: string;
  deterministic: true;
  runtimeImportId: string;
  totalMatches: number;
  returnedCount: number;
  offset: number;
  limit: number;
  results: TapReferenceResult[];
  issues: TapQueryIssue[];
  proof: {
    runtimeManifestHash: string;
    queryHash: string;
    resultHash: string;
  };
}
