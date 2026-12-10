import type { ContractFinding, ContractModel, ContractType } from "../types";

const DURATION = /(\d{1,2})\s*(month|months|year|years)/i;
const GEO = /\b(north america|europe|asia-pacific|worldwide|global|anywhere in|multiple countries|all territories)\b/i;
const ACTIVITY = /\b(software|technology services|data analytics|artificial intelligence|machine learning|cloud computing|related services|any competing business|similar business)\b/i;
const NON_SOLICIT = /\b(non-?solicit|shall not solicit or hire any employee|shall not hire)\b/i;

export function detectRestrictiveCovenantOverbreadth(
  model: ContractModel,
  contractType: ContractType = "general"
): ContractFinding[] {
  if (!["non_compete", "employment", "general"].includes(contractType)) return [];
  const text = model.sections.map((section) => section.bodyText).join(" ");
  if (!/non-?compete|restrictive covenant|shall not compete|shall not solicit/i.test(text)) return [];

  const durationMatch = text.match(DURATION);
  const months = durationMatch
    ? Number(durationMatch[1]) * (/year/i.test(durationMatch[2]) ? 12 : 1)
    : 0;
  const broadGeo = GEO.test(text);
  const broadActivity = ACTIVITY.test(text);
  const nonSolicit = NON_SOLICIT.test(text);

  let severity: ContractFinding["severity"] = "MED";
  let raw = 5;
  if (broadActivity && broadGeo && months >= 24) {
    severity = "CRITICAL";
    raw = 9;
  } else if (broadGeo || months > 24 || (nonSolicit && months > 24)) {
    severity = "HIGH";
    raw = 7;
  }

  if (months === 0 && !broadGeo && !broadActivity && !nonSolicit) return [];
  const anchor = model.sections.find((section) => /non-?compete|restrictive covenant|solicit|compete/i.test(section.bodyText)) ?? model.sections[0];
  if (!anchor) return [];
  const idx = anchor.bodyText.search(/non-?compete|restrictive covenant|solicit|compete/i);
  const headingLen = anchor.sourceSpan.text.length - anchor.bodyText.length;
  const absStart = anchor.sourceSpan.start + headingLen + Math.max(0, idx);

  return [{
    code: "CONTRACT_RESTRICTIVE_COVENANT_OVERBREADTH",
    severity,
    severity_raw: raw,
    why: `Restrictive covenant appears overbroad${months ? ` with ${months}-month duration` : ""}${broadGeo ? ", multi-region geography" : ""}${broadActivity ? ", and industry-wide activity scope" : ""}.`,
    evidence: [anchor.bodyText.slice(Math.max(0, idx - 30), Math.min(anchor.bodyText.length, idx + 180)).trim()],
    tags: ["obligation", "restrictive-covenant"],
    occurrences: [{
      id: `restrictive-covenant-${anchor.id}`,
      start: absStart,
      end: absStart + 100,
      text: anchor.bodyText.slice(Math.max(0, idx), Math.min(anchor.bodyText.length, idx + 120)).trim(),
    }],
    contractCategory: "obligation",
  }];
}
