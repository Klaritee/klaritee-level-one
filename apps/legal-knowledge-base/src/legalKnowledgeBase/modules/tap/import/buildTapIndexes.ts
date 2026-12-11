import { sha256Hex } from '../../../core/hash.js';
import { createTapCategoryId, createTapReferenceId } from '../engine/tapFingerprint.js';
import { getMappedPrimitiveIdsForTapCategoryName } from '../primitiveRegistry.js';
import { TAP_PRIMITIVES } from '../primitiveRegistry.js';
import type { TapCategory, TapContract, TapLookupIndex, TapPrimitive, TapReference, TapSpan, TapSpanIndex, TapCorpusManifest } from '../types.js';
import type { TapNormalizedDocument } from './normalizeTapText.js';

interface BuildTapCorpusParams {
  importId: string;
  version: string;
  normalizedDocuments: TapNormalizedDocument[];
  xlsxFileNames: string[];
  pdfFiles: string[];
  fileMetadata: Record<string, { fileId: string; relativePath: string; hash: string }>;
  readmeText: string;
  masterClauses: string;
}

interface BuildTapCorpusResult {
  manifest: TapCorpusManifest;
  categories: TapCategory[];
  contracts: TapContract[];
  references: TapReference[];
  primitives: TapPrimitive[];
  spanIndex: TapSpanIndex;
  lookupIndex: TapLookupIndex;
}

function generateCategoryName(categoryName: string): string {
  return categoryName.trim();
}

function createCategoryMap(documents: TapNormalizedDocument[]): Map<string, TapCategory> {
  const categories = new Map<string, TapCategory>();
  for (const document of documents) {
    for (const reference of document.references) {
      const categoryName = generateCategoryName(reference.categoryName);
      if (!categories.has(categoryName)) {
        categories.set(categoryName, {
          categoryId: createTapCategoryId(categoryName),
          name: categoryName,
          source: 'tap',
          labelFile: undefined,
          mappedPrimitiveIds: getMappedPrimitiveIdsForTapCategoryName(categoryName)
        });
      }
    }
  }
  return categories;
}

function createReferenceList(documents: TapNormalizedDocument[]): { references: TapReference[]; spans: TapSpan[] } {
  const references: TapReference[] = [];
  const spans: TapSpan[] = [];

  for (const document of documents) {
    for (const reference of document.references) {
      const referenceId = createTapReferenceId(document.contractId, reference.qaId);
      const categoryId = createTapCategoryId(reference.categoryName);
      const answerRecords = reference.answers.map((answer) => {
        const spanId = sha256Hex(`${referenceId}:${answer.text}:${answer.answerStart ?? 'null'}:${answer.resolvedSpan.resolvedBy}`);
        const tapSpan: TapSpan = {
          spanId: `TAP_SPAN_${spanId}`,
          contractId: document.contractId,
          referenceId,
          text: answer.resolvedSpan.text,
          start: answer.resolvedSpan.start,
          end: answer.resolvedSpan.end,
          normalizedStart: answer.resolvedSpan.normalizedStart,
          normalizedEnd: answer.resolvedSpan.normalizedEnd,
          resolvedBy: answer.resolvedSpan.resolvedBy
        };
        spans.push(tapSpan);

        return {
          answerId: `TAP_ANSWER_${sha256Hex(`${referenceId}:${answer.text}`)}`,
          text: answer.text,
          answerStart: answer.answerStart,
          matchedSpanId: tapSpan.spanId
        };
      });

      references.push({
        referenceId,
        contractId: document.contractId,
        categoryId,
        mappedPrimitiveIds: getMappedPrimitiveIdsForTapCategoryName(reference.categoryName),
        question: reference.question,
        answers: answerRecords,
        rawContext: reference.rawContext,
        normalizedContext: reference.normalizedContext,
        sourceFile: document.sourceFile
      });
    }
  }

  return { references, spans };
}

function buildLookupIndex(references: TapReference[]): TapLookupIndex {
  const byContract: Record<string, string[]> = {};
  const byCategory: Record<string, string[]> = {};
  const byQuestion: Record<string, string> = {};
  for (const reference of references) {
    byContract[reference.contractId] = [...(byContract[reference.contractId] || []), reference.referenceId];
    byCategory[reference.categoryId] = [...(byCategory[reference.categoryId] || []), reference.referenceId];
    byQuestion[reference.referenceId] = reference.question;
  }
  return {
    byContract: Object.fromEntries(Object.entries(byContract).sort(([a], [b]) => a.localeCompare(b))),
    byCategory: Object.fromEntries(Object.entries(byCategory).sort(([a], [b]) => a.localeCompare(b))),
    byQuestion: Object.fromEntries(Object.entries(byQuestion).sort(([a], [b]) => a.localeCompare(b)))
  };
}

export function buildTapCorpus(params: BuildTapCorpusParams): BuildTapCorpusResult {
  const categories = createCategoryMap(params.normalizedDocuments);
  const contracts: TapContract[] = params.normalizedDocuments.map((document) => {
    const contractHash = sha256Hex(document.rawText);
    const categoryIds = Array.from(new Set(document.references.map((reference) => createTapCategoryId(reference.categoryName)))).sort();
    const referenceIds = document.references.map((reference) => createTapReferenceId(document.contractId, reference.qaId)).sort();
    return {
      contractId: document.contractId,
      title: document.title,
      sourceFile: document.sourceFile,
      rawText: document.rawText,
      normalizedText: document.normalizedText,
      hash: contractHash,
      categoryIds,
      referenceIds
    };
  });

  const { references, spans } = createReferenceList(params.normalizedDocuments);
  const primitives = TAP_PRIMITIVES;
  const lookupIndex = buildLookupIndex(references);

  const manifest: TapCorpusManifest = {
    importId: params.importId,
    version: params.version,
    source: 'tap',
    generatedBy: 'tap-import-pipeline',
    contractCount: contracts.length,
    categoryCount: categories.size,
    referenceCount: references.length,
    fileCount: Object.keys(params.fileMetadata).length,
    files: Object.values(params.fileMetadata).sort((a, b) => a.relativePath.localeCompare(b.relativePath)),
    categories: Array.from(categories.values()).sort((a, b) => a.categoryId.localeCompare(b.categoryId))
  };

  return {
    manifest,
    categories: Array.from(categories.values()).sort((a, b) => a.categoryId.localeCompare(b.categoryId)),
    contracts: contracts.sort((a, b) => a.contractId.localeCompare(b.contractId)),
    references: references.sort((a, b) => a.referenceId.localeCompare(b.referenceId)),
    primitives: primitives.sort((a, b) => a.primitiveId.localeCompare(b.primitiveId)),
    spanIndex: { spans: spans.sort((a, b) => a.spanId.localeCompare(b.spanId)) },
    lookupIndex,
  };
}
