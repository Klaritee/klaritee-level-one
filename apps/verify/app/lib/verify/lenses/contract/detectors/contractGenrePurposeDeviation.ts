import type { ContractFinding, ContractModel, ContractType } from "../types";

const NDA_DEVIATIONS = [
  /\b(pay(?:ment|able)?|fee|fees|price|royalt(?:y|ies))\b/i,
  /\bassign(?:ment)?|intellectual property|work for hire|inventions?\b/i,
  /\bnon-?solicit|non-?compete|shall not solicit or hire\b/i,
  /\bindemnif/i,
  /\bliability cap|unlimited liability\b/i,
];

const NON_COMPETE_DEVIATIONS = [
  /\bindemnif/i,
  /\bpay(?:ment|able)?|fee|fees|price\b/i,
];

export function detectGenrePurposeDeviation(
  model: ContractModel,
  contractType: ContractType = "general"
): ContractFinding[] {
  const allText = model.sections.map((section) => section.bodyText).join(" ");
  let matches: string[] = [];

  if (contractType === "nda") {
    matches = NDA_DEVIATIONS.filter((pattern) => pattern.test(allText)).map((pattern) => pattern.source);
  } else if (contractType === "non_compete") {
    matches = NON_COMPETE_DEVIATIONS.filter((pattern) => pattern.test(allText)).map((pattern) => pattern.source);
  } else {
    return [];
  }

  if (matches.length === 0) return [];
  const severity: ContractFinding["severity"] = matches.length >= 5 ? "CRITICAL" : matches.length >= 3 ? "HIGH" : matches.length >= 2 ? "MED" : "LOW";
  const raw = severity === "CRITICAL" ? 9 : severity === "HIGH" ? 7 : severity === "MED" ? 5 : 3;
  const anchor = model.sections[0];
  if (!anchor) return [];
  return [{
    code: "CONTRACT_GENRE_PURPOSE_DEVIATION",
    severity,
    severity_raw: raw,
    why: `This ${contractType.replace(/_/g, " ")} includes ${matches.length} clause category${matches.length === 1 ? "" : "ies"} that do not fit the contract's core purpose.`,
    evidence: model.sections.map((section) => section.bodyText).filter(Boolean).slice(0, 3),
    tags: ["structural", "genre"],
    occurrences: [{
      id: `genre-purpose-${contractType}`,
      start: anchor.sourceSpan.start,
      end: anchor.sourceSpan.end,
      text: anchor.sourceSpan.text.slice(0, 200),
    }],
    contractCategory: "structural",
  }];
}
