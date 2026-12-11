import { TAP_PRIMITIVES } from '../primitiveRegistry.js';
import type { TapCorpusManifest, TapCategory, TapContract, TapLookupIndex, TapPrimitive, TapReference, TapSpan, TapSpanIndex, TapValidationReport } from '../types.js';

interface TapCorpusValidationInput {
  manifest: TapCorpusManifest;
  categories: TapCategory[];
  contracts: TapContract[];
  references: TapReference[];
  primitives: TapPrimitive[];
  spanIndex: TapSpanIndex;
  lookupIndex: TapLookupIndex;
}

function findDuplicateIds<T, K extends keyof T>(items: T[], idKey: K): string[] {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const item of items) {
    const id = String(item[idKey]);
    if (seen.has(id)) {
      duplicates.push(id);
    } else {
      seen.add(id);
    }
  }
  return duplicates;
}

export function validateTapCorpus(corpus: TapCorpusValidationInput): TapValidationReport {
  const issues: string[] = [];

  if (!corpus.manifest.importId) {
    issues.push('Manifest importId is missing.');
  }

  if (corpus.contracts.length !== corpus.manifest.contractCount) {
    issues.push(`Manifest contractCount (${corpus.manifest.contractCount}) does not match actual contract count (${corpus.contracts.length}).`);
  }

  if (corpus.categories.length !== corpus.manifest.categoryCount) {
    issues.push(`Manifest categoryCount (${corpus.manifest.categoryCount}) does not match actual category count (${corpus.categories.length}).`);
  }

  const duplicateCategories = findDuplicateIds(corpus.categories, 'categoryId');
  if (duplicateCategories.length) {
    issues.push(`Duplicate categoryIds found: ${duplicateCategories.join(', ')}`);
  }

  const duplicateContracts = findDuplicateIds(corpus.contracts, 'contractId');
  if (duplicateContracts.length) {
    issues.push(`Duplicate contractIds found: ${duplicateContracts.join(', ')}`);
  }

  const duplicateReferences = findDuplicateIds(corpus.references, 'referenceId');
  if (duplicateReferences.length) {
    issues.push(`Duplicate referenceIds found: ${duplicateReferences.join(', ')}`);
  }

  const duplicatePrimitives = findDuplicateIds(corpus.primitives, 'primitiveId');
  if (duplicatePrimitives.length) {
    issues.push(`Duplicate primitiveIds found: ${duplicatePrimitives.join(', ')}`);
  }


  const registryPrimitiveIds = new Set(TAP_PRIMITIVES.map((primitive) => primitive.primitiveId));
  const corpusPrimitiveIds = new Set(corpus.primitives.map((primitive) => primitive.primitiveId));
  for (const primitive of corpus.primitives) {
    if (!primitive.primitiveId.startsWith('TAP_PRIM_')) {
      issues.push(`Primitive ID does not start with TAP_PRIM_: ${primitive.primitiveId}`);
    }
    if (!registryPrimitiveIds.has(primitive.primitiveId)) {
      issues.push(`Primitive is not in curated TAP registry: ${primitive.primitiveId}`);
    }
    if (primitive.primitiveId.startsWith('TAP_PRIM_') && /^TAP_PRIM_[a-f0-9]{64}$/.test(primitive.primitiveId)) {
      issues.push(`Legacy answer-derived primitive ID found: ${primitive.primitiveId}`);
    }
    if (primitive.deterministic !== true) {
      issues.push(`Primitive is not marked deterministic: ${primitive.primitiveId}`);
    }
  }
  for (const registryId of registryPrimitiveIds) {
    if (!corpusPrimitiveIds.has(registryId)) {
      issues.push(`Curated TAP primitive missing from corpus output: ${registryId}`);
    }
  }

  for (const category of corpus.categories) {
    for (const primitiveId of category.mappedPrimitiveIds) {
      if (!corpusPrimitiveIds.has(primitiveId)) {
        issues.push(`Category ${category.categoryId} maps to unknown primitiveId: ${primitiveId}`);
      }
    }
  }

  for (const reference of corpus.references) {
    for (const primitiveId of reference.mappedPrimitiveIds) {
      if (!corpusPrimitiveIds.has(primitiveId)) {
        issues.push(`Reference ${reference.referenceId} maps to unknown primitiveId: ${primitiveId}`);
      }
    }
  }

  const duplicateSpans = findDuplicateIds(corpus.spanIndex.spans, 'spanId');
  if (duplicateSpans.length) {
    issues.push(`Duplicate spanIds found: ${duplicateSpans.join(', ')}`);
  }

  const unresolvedSpans = corpus.spanIndex.spans.filter((span) => span.resolvedBy === 'unresolved');
  if (unresolvedSpans.length) {
    issues.push(`Unresolved spans found: ${unresolvedSpans.length}`);
  }

  const invalidLookupReferences = new Set<string>();
  const referenceIds = new Set(corpus.references.map((reference) => reference.referenceId));
  for (const [contractId, ids] of Object.entries(corpus.lookupIndex.byContract)) {
    for (const id of ids) {
      if (!referenceIds.has(id)) {
        invalidLookupReferences.add(id);
      }
    }
  }
  for (const [categoryId, ids] of Object.entries(corpus.lookupIndex.byCategory)) {
    for (const id of ids) {
      if (!referenceIds.has(id)) {
        invalidLookupReferences.add(id);
      }
    }
  }
  if (invalidLookupReferences.size) {
    issues.push(`Lookup index contains invalid reference IDs: ${Array.from(invalidLookupReferences).sort().join(', ')}`);
  }

  return {
    importId: corpus.manifest.importId,
    issues,
    contractCount: corpus.contracts.length,
    referenceCount: corpus.references.length,
    unresolvedSpanCount: unresolvedSpans.length,
    categoryCount: corpus.categories.length,
    fileCount: corpus.manifest.fileCount
  };
}
