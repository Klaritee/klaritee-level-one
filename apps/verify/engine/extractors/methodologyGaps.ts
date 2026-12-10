// engine/extractors/methodologyGaps.ts
// Detect scoring/ranking/evaluation tables and check for methodology disclosure
// Returns structured array of missing methodology elements

import { DocumentSection, sectionForOffset } from "../utils/segmenter";

export type MethodologyGap = {
  sectionId: number;
  scoringDetected: string; // what scoring language triggered detection
  missingElements: string[]; // checklist of undisclosed methodology elements
  context: string;
};

// ============================================
// SCORING DETECTION SIGNALS
// ============================================

const SCORING_SIGNALS = [
  "score",
  "scored",
  "scores",
  "scoring",
  "weighted",
  "weighting",
  "criteria",
  "criterion",
  "ranked",
  "ranking",
  "rankings",
  "rating",
  "ratings",
  "rated",
  "out of 5",
  "out of 10",
  "out of 100",
  "points",
  "grade",
  "graded",
  "grading",
  "tier",
  "tiered",
  "benchmark",
  "benchmarked",
  "evaluated",
  "evaluation matrix",
  "scorecard",
  "rubric",
];

// Numeric score patterns (8.6, 7.5/10, 4/5, 92/100)
const NUMERIC_SCORE_PATTERNS = [
  /\b\d+(?:\.\d+)?\s*(?:\/|out\s+of)\s*(?:5|10|100)\b/gi,
  /\b(?:score|rating|grade)\s*(?::|of|=)\s*\d+(?:\.\d+)?/gi,
  /\b\d+(?:\.\d+)?\s*(?:points?|pts?)\b/gi,
];

// ============================================
// METHODOLOGY DISCLOSURE SIGNALS
// ============================================

const METHODOLOGY_DISCLOSURE_SIGNALS = [
  "methodology",
  "method",
  "methods",
  "weights",
  "weighting method",
  "weighting criteria",
  "weight distribution",
  "rubric",
  "scoring rubric",
  "evaluation rubric",
  "sample size",
  "n=",
  "n =",
  "respondents",
  "participants",
  "evaluators",
  "evaluator",
  "assessors",
  "assessor",
  "reviewer",
  "reviewers",
  "raters",
  "based on criteria defined",
  "criteria defined as",
  "criteria include",
  "criteria were",
  "evaluation criteria",
  "defined as follows",
  "scoring method",
  "assessment framework",
  "evaluation framework",
  "measurement approach",
  "data collection",
  "confidence interval",
  "margin of error",
  "statistical significance",
  "p-value",
  "control group",
  "test group",
  "double-blind",
  "randomized",
  "stratified",
];

// ============================================
// METHODOLOGY ELEMENT CHECKLIST
// ============================================

const METHODOLOGY_ELEMENTS = [
  {
    label: "Weighting method",
    signals: [
      "weights",
      "weighting",
      "weight distribution",
      "weighted by",
      "weighting method",
    ],
  },
  {
    label: "Sample size",
    signals: ["sample size", "n=", "n =", "respondents", "participants"],
  },
  {
    label: "Scoring rubric",
    signals: [
      "rubric",
      "scoring rubric",
      "evaluation rubric",
      "criteria defined",
    ],
  },
  {
    label: "Evaluator roles/credentials",
    signals: [
      "evaluators",
      "evaluator",
      "assessors",
      "raters",
      "reviewers",
      "reviewer",
    ],
  },
  {
    label: "Methodology section",
    signals: [
      "methodology",
      "scoring method",
      "assessment framework",
      "evaluation framework",
    ],
  },
  {
    label: "Conflict disclosure",
    signals: [
      "conflict of interest",
      "disclosure",
      "independence",
      "impartial",
      "unbiased",
    ],
  },
  {
    label: "Data collection method",
    signals: ["data collection", "measurement approach", "data gathered"],
  },
  {
    label: "Statistical validation",
    signals: [
      "confidence interval",
      "margin of error",
      "statistical significance",
      "p-value",
    ],
  },
];

// ============================================
// MAIN EXTRACTOR
// ============================================

export function extractMethodologyGaps(
  text: string,
  sections: DocumentSection[]
): MethodologyGap[] {
  const gaps: MethodologyGap[] = [];

  for (const section of sections) {
    const lowerSection = section.text.toLowerCase();
    let scoringDetected: string | null = null;

    // Check for scoring language in this section
    for (const signal of SCORING_SIGNALS) {
      if (lowerSection.includes(signal.toLowerCase())) {
        scoringDetected = signal;
        break;
      }
    }

    // Also check numeric score patterns
    if (!scoringDetected) {
      for (const pattern of NUMERIC_SCORE_PATTERNS) {
        const regex = new RegExp(pattern.source, pattern.flags);
        const match = regex.exec(section.text);
        if (match) {
          scoringDetected = match[0];
          break;
        }
      }
    }

    if (!scoringDetected) continue;

    // Check which methodology elements are missing from this section
    // Also check ±1 adjacent section for methodology disclosure
    const adjacentText = sections
      .filter(
        (s) =>
          s.id === section.id ||
          s.id === section.id - 1 ||
          s.id === section.id + 1
      )
      .map((s) => s.text)
      .join(" ")
      .toLowerCase();

    const missingElements: string[] = [];
    for (const element of METHODOLOGY_ELEMENTS) {
      const hasSignal = element.signals.some((sig) =>
        adjacentText.includes(sig.toLowerCase())
      );
      if (!hasSignal) {
        missingElements.push(element.label);
      }
    }

    // Only flag if missing 2+ elements (having 1 missing is marginal)
    if (missingElements.length >= 2) {
      gaps.push({
        sectionId: section.id,
        scoringDetected,
        missingElements,
        context: section.text.slice(0, 200).trim(),
      });
    }
  }

  return gaps;
}