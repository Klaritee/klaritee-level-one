export interface RawCuadAnswer {
  text: string;
  answer_start?: number;
}

export interface RawCuadQA {
  id: string;
  question: string;
  answers: RawCuadAnswer[];
  is_impossible?: boolean;
}

export interface RawCuadParagraph {
  context: string;
  qas: RawCuadQA[];
}

export interface RawCuadDocument {
  title: string;
  paragraphs: RawCuadParagraph[];
}

export interface TapFileMetadata {
  fileId: string;
  relativePath: string;
  hash: string;
}

export interface TapCategory {
  categoryId: string;
  name: string;
  source: 'tap';
  labelFile?: string;
  mappedPrimitiveIds: string[];
}

export interface TapContract {
  contractId: string;
  title: string;
  sourceFile?: string;
  rawText: string;
  normalizedText: string;
  hash: string;
  categoryIds: string[];
  referenceIds: string[];
}

export interface TapReferenceAnswer {
  answerId: string;
  text: string;
  answerStart: number | null;
  matchedSpanId: string;
}

export interface TapReference {
  referenceId: string;
  contractId: string;
  categoryId: string;
  mappedPrimitiveIds: string[];
  question: string;
  answers: TapReferenceAnswer[];
  rawContext: string;
  normalizedContext: string;
  sourceFile?: string;
}

export interface TapPrimitive {
  primitiveId: string;
  name: string;
  legalFunction: string;
  requiredAnchors: string[];
  optionalAnchors: string[];
  exclusionAnchors: string[];
  riskDimensions: string[];
  mappedTapCategoryIds: string[];
  deterministic: true;
}


export interface TapSpan {
  spanId: string;
  contractId: string;
  referenceId: string;
  text: string;
  start: number | null;
  end: number | null;
  normalizedStart: number | null;
  normalizedEnd: number | null;
  resolvedBy: 'answer_start' | 'exact_match' | 'normalized_whitespace' | 'unresolved';
}

export interface TapSpanIndex {
  spans: TapSpan[];
}

export interface TapLookupIndex {
  byContract: Record<string, string[]>;
  byCategory: Record<string, string[]>;
  byQuestion: Record<string, string>;
}

export interface TapCorpusManifest {
  importId: string;
  version: string;
  source: 'tap';
  generatedBy: string;
  contractCount: number;
  categoryCount: number;
  referenceCount: number;
  fileCount: number;
  files: TapFileMetadata[];
  categories: TapCategory[];
}

export interface TapValidationReport {
  importId: string;
  issues: string[];
  contractCount: number;
  referenceCount: number;
  unresolvedSpanCount: number;
  categoryCount: number;
  fileCount: number;
}
