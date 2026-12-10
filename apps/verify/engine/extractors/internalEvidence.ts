// engine/extractors/internalEvidence.ts
// Detect claims citing internal/proprietary data and list required substantiation artifacts
// Returns structured array with artifact checklists

import { DocumentSection, sectionForOffset } from "../utils/segmenter";

export type InternalEvidenceClaim = {
  text: string; // the matched phrase
  sectionId: number;
  context: string; // surrounding text
  artifactChecklist: string[]; // what artifacts would substantiate this claim
};

// ============================================
// INTERNAL DATA SIGNALS
// ============================================

const INTERNAL_DATA_TRIGGERS = [
  "pilot",
  "pilot program",
  "pilot data",
  "pilot results",
  "pilot phase",
  "pilot project",
  "survey",
  "survey results",
  "survey data",
  "survey found",
  "survey of",
  "internal review",
  "internal analysis",
  "internal assessment",
  "internal audit",
  "internal study",
  "our data",
  "our review",
  "our analysis",
  "our assessment",
  "our findings",
  "our research",
  "our evaluation",
  "our testing",
  "our metrics",
  "our benchmarks",
  "we analyzed",
  "we found",
  "we determined",
  "we observed",
  "we surveyed",
  "we measured",
  "we assessed",
  "we evaluated",
  "we tested",
  "we calculated",
  "we reviewed",
  "we identified",
  "firm data",
  "firm's data",
  "firm's analysis",
  "company data",
  "company's data",
  "proprietary data",
  "proprietary analysis",
  "proprietary research",
  "proprietary model",
  "in-house analysis",
  "in-house research",
  "in-house data",
  "in-house testing",
  "internal benchmarks",
  "internal metrics",
  "internal testing",
  "team review",
  "team analysis",
  "team assessment",
  "department review",
  "department analysis",
];

// ============================================
// ARTIFACT MAPPING
// Maps signal types to required substantiation artifacts
// ============================================

function determineArtifacts(triggerPhrase: string): string[] {
  const lower = triggerPhrase.toLowerCase();

  if (lower.includes("pilot")) {
    return [
      "Pilot scope document (participants, timeline, methodology)",
      "Raw dataset or results log",
      "Sampling method and selection criteria",
      "Success/failure criteria defined pre-pilot",
      "Anonymized participant examples",
    ];
  }

  if (lower.includes("survey")) {
    return [
      "Survey instrument (questionnaire)",
      "Sampling method and response rate",
      "Raw response dataset",
      "Statistical analysis methodology",
      "Margin of error / confidence interval",
    ];
  }

  if (
    lower.includes("review") ||
    lower.includes("assessment") ||
    lower.includes("audit")
  ) {
    return [
      "Review scope and methodology",
      "Evaluator credentials and roles",
      "Scoring rubric or criteria used",
      "Raw evaluation data",
      "Date range covered",
    ];
  }

  if (
    lower.includes("analyzed") ||
    lower.includes("analysis") ||
    lower.includes("evaluated")
  ) {
    return [
      "Source dataset description",
      "Analysis methodology",
      "Calculation worksheet or model",
      "Assumptions and parameters",
      "Date range of data analyzed",
    ];
  }

  if (lower.includes("tested") || lower.includes("testing")) {
    return [
      "Test protocol and methodology",
      "Test environment specifications",
      "Raw test results data",
      "Pass/fail criteria defined pre-test",
      "Anonymized test examples",
    ];
  }

  if (
    lower.includes("benchmark") ||
    lower.includes("metric") ||
    lower.includes("measured")
  ) {
    return [
      "Measurement methodology",
      "Baseline and comparison periods",
      "Raw measurement data",
      "Calculation worksheet",
      "Data collection instrument",
    ];
  }

  if (lower.includes("model") || lower.includes("calculated")) {
    return [
      "Model specification and assumptions",
      "Input data sources",
      "Calculation worksheet",
      "Sensitivity analysis",
      "Validation methodology",
    ];
  }

  if (lower.includes("proprietary") || lower.includes("in-house")) {
    return [
      "Data source description",
      "Collection methodology",
      "Processing methodology",
      "Raw dataset or summary statistics",
      "Date range covered",
    ];
  }

  // Default artifact checklist
  return [
    "Raw dataset",
    "Sampling method",
    "Analysis methodology",
    "Calculation worksheet",
    "Anonymized examples",
  ];
}

// ============================================
// MAIN EXTRACTOR
// ============================================

export function extractInternalEvidence(
  text: string,
  sections: DocumentSection[]
): InternalEvidenceClaim[] {
  const claims: InternalEvidenceClaim[] = [];
  const lowerText = text.toLowerCase();
  const seen = new Set<string>();
  const contextChars = 80;

  for (const trigger of INTERNAL_DATA_TRIGGERS) {
    const lowerTrigger = trigger.toLowerCase();
    let pos = 0;

    while ((pos = lowerText.indexOf(lowerTrigger, pos)) !== -1) {
      // Deduplicate by position range (within 20 chars = same match)
      const posKey = `${Math.floor(pos / 20)}`;
      if (seen.has(posKey)) {
        pos += lowerTrigger.length;
        continue;
      }
      seen.add(posKey);

      const start = Math.max(0, pos - contextChars);
      const end = Math.min(text.length, pos + trigger.length + contextChars);

      claims.push({
        text: trigger,
        sectionId: sectionForOffset(sections, pos),
        context: text.slice(start, end).trim(),
        artifactChecklist: determineArtifacts(trigger),
      });

      pos += lowerTrigger.length;
    }
  }

  // Sort by position, deduplicate by sectionId + trigger category
  claims.sort((a, b) => {
    const posA = text.toLowerCase().indexOf(a.text.toLowerCase());
    const posB = text.toLowerCase().indexOf(b.text.toLowerCase());
    return posA - posB;
  });

  return claims;
}