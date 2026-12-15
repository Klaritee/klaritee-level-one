import {
  CONTRACT_TERM_CATEGORY_METADATA,
  type ContractTermCategory,
} from "../terms/categories";
import { CRANE_SHOREE_REGISTRY_VERSION } from "../terms/registry";
import type { CraneShoreeTermAnalysisResult } from "../terms/types";
import { buildTermGroups } from "../presentation/buildTermHighlights";
import type {
  CraneReportCategory,
  CraneReportData,
  CraneReportFinding,
  CraneReportOccurrence,
} from "./craneReportTypes";

const REPORT_SCHEMA_VERSION = "1.0.0";
const CONTEXT_RADIUS = 90;

const CATEGORY_LABEL = new Map<ContractTermCategory, { label: string; description: string }>(
  CONTRACT_TERM_CATEGORY_METADATA.map((entry) => [
    entry.id,
    { label: entry.label, description: entry.description },
  ]),
);

export type BuildCraneReportOptions = {
  generatedAt: string;
  documentName?: string;
  analysisMode?: string;
};

/** Start offset of every paragraph, split on blank lines, in source order. */
function paragraphStarts(sourceText: string): number[] {
  const starts: number[] = [0];
  const re = /\n[ \t]*\n/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(sourceText)) !== null) {
    starts.push(match.index + match[0].length);
  }
  return starts;
}

function paragraphReference(starts: number[], offset: number): string {
  let index = 0;
  for (let i = 0; i < starts.length; i += 1) {
    if (offset >= starts[i]) index = i;
    else break;
  }
  return `Paragraph ${index + 1}`;
}

function contextExcerpt(sourceText: string, start: number, end: number): string {
  const from = Math.max(0, start - CONTEXT_RADIUS);
  const to = Math.min(sourceText.length, end + CONTEXT_RADIUS);
  let slice = sourceText.slice(from, to).replace(/\s+/g, " ").trim();
  if (from > 0) slice = `…${slice}`;
  if (to < sourceText.length) slice = `${slice}…`;
  return slice;
}

function countExplanatory(finding: {
  plainEnglishMeaning: string;
  whatItMeansForYou: string;
  technicalMeaning: string;
}): number {
  return [
    finding.plainEnglishMeaning,
    finding.whatItMeansForYou,
    finding.technicalMeaning,
  ].filter((value) => value.trim().length > 0).length;
}

/**
 * Pure adapter: Crane & Shoree engine result → normalized report model.
 * No analysis, no LLM, no persistence, no invented values. Only categories that
 * activated are included; the score/severity the engine never produces is
 * simply absent from the model.
 */
export function buildCraneShoreeReportData(
  result: CraneShoreeTermAnalysisResult,
  options: BuildCraneReportOptions,
): CraneReportData {
  const source = result.sourceText;
  const starts = paragraphStarts(source);
  const groups = buildTermGroups(result.occurrences);

  const findings: CraneReportFinding[] = groups.map((group) => {
    const occurrences: CraneReportOccurrence[] = group.occurrences.map((occ) => ({
      occurrenceId: occ.occurrenceId,
      matchedText: occ.matchedText,
      contextExcerpt: contextExcerpt(source, occ.startOffset, occ.endOffset),
      paragraphReference: paragraphReference(starts, occ.startOffset),
      characterStart: occ.startOffset,
      characterEnd: occ.endOffset,
      locationVerified:
        source.slice(occ.startOffset, occ.endOffset) === occ.matchedText,
    }));
    const meta = CATEGORY_LABEL.get(group.category);
    const base = {
      finding: group.canonicalTerm,
      canonicalId: group.termId,
      matchedLanguage: group.occurrences[0]?.matchedText ?? group.canonicalTerm,
      category: meta?.label ?? group.category,
      categoryId: group.category,
      detectorId: group.termId,
      occurrenceCount: group.occurrenceCount,
      plainEnglishMeaning: group.plainDefinition,
      whatItMeansForYou: group.whyItMatters,
      technicalMeaning: group.technicalDefinition,
      inspectNearby: group.inspectNearby,
      occurrences,
    };
    return { ...base, explanatoryFieldsPresent: countExplanatory(base) };
  });

  // Group findings by category, keeping only categories that activated,
  // ordered by first appearance in the document.
  const categoryOrder: ContractTermCategory[] = [];
  const byCategory = new Map<ContractTermCategory, CraneReportFinding[]>();
  for (const finding of findings) {
    const bucket = byCategory.get(finding.categoryId);
    if (bucket) bucket.push(finding);
    else {
      byCategory.set(finding.categoryId, [finding]);
      categoryOrder.push(finding.categoryId);
    }
  }

  const categories: CraneReportCategory[] = categoryOrder.map((id) => {
    const bucket = byCategory.get(id) ?? [];
    const meta = CATEGORY_LABEL.get(id);
    return {
      categoryId: id,
      name: meta?.label ?? id,
      description: meta?.description ?? "",
      uniqueFindings: bucket.length,
      totalOccurrences: bucket.reduce((sum, f) => sum + f.occurrenceCount, 0),
      findings: bucket,
    };
  });

  const mostFrequent = findings.reduce<CraneReportFinding | null>(
    (best, f) => (best === null || f.occurrenceCount > best.occurrenceCount ? f : best),
    null,
  );
  const highestVolumeCategory = categories.reduce<CraneReportCategory | null>(
    (best, c) => (best === null || c.totalOccurrences > best.totalOccurrences ? c : best),
    null,
  );

  const totalLocations = findings.reduce((sum, f) => sum + f.occurrences.length, 0);
  const verifiedLocations = findings.reduce(
    (sum, f) => sum + f.occurrences.filter((o) => o.locationVerified).length,
    0,
  );

  const inputPresent = result.inputHash.length > 0;
  const resultPresent = result.deterministicOutputHash.length > 0;
  const allAnchored = verifiedLocations === totalLocations;
  const overallStatus: CraneReportData["verification"]["overallStatus"] =
    inputPresent && resultPresent && allAnchored
      ? "VERIFIED"
      : inputPresent || resultPresent
        ? "PARTIALLY VERIFIED"
        : "UNVERIFIED";

  return {
    metadata: {
      documentName: options.documentName?.trim() || "Untitled Analysis",
      analysisId: result.deterministicOutputHash.slice(0, 16) || "unavailable",
      generatedAt: options.generatedAt,
      analysisMode: options.analysisMode?.trim() || "Contract term analysis",
      systemVersion: `Crane & Shoree Legal Terms v${CRANE_SHOREE_REGISTRY_VERSION}`,
      reportSchemaVersion: REPORT_SCHEMA_VERSION,
      wordCount: source.split(/\s+/).filter(Boolean).length,
      characterCount: source.length,
    },
    summary: {
      uniqueFindings: result.uniqueTermCount,
      totalOccurrences: result.occurrenceCount,
      categoriesActivated: categories.length,
      categoriesEvaluated: CONTRACT_TERM_CATEGORY_METADATA.length,
      mostFrequentFinding: mostFrequent?.finding ?? null,
      mostFrequentCount: mostFrequent?.occurrenceCount ?? 0,
      highestVolumeCategory: highestVolumeCategory?.name ?? null,
      highestVolumeCategoryCount: highestVolumeCategory?.totalOccurrences ?? 0,
      sourceLocationsVerified: verifiedLocations,
      totalLocations,
    },
    verification: {
      inputHash: result.inputHash,
      registryHash: result.registryHash,
      occurrencesHash: result.occurrencesHash,
      resultHash: result.deterministicOutputHash,
      inputPresent,
      systemVersionPresent: true,
      resultPresent,
      allAnchored,
      overallStatus,
    },
    categories,
    rawResultJson: JSON.stringify(result, null, 2),
  };
}
