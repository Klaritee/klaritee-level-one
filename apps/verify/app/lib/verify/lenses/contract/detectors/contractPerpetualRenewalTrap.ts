// CONTRACT_PERPETUAL_RENEWAL_TRAP (Super)
// Auto-renewal + term > 1yr + notice < 60 days + buried clause.

import type { ContractModel, ContractFinding } from "../types";

function extractDays(text: string): number | null {
  const d = text.match(/(\d+)\s*(?:days?|business\s+days?)/i);
  if (d) return parseInt(d[1], 10);
  const m = text.match(/(\d+)\s*months?/i);
  if (m) return parseInt(m[1], 10) * 30;
  return null;
}

function extractYears(text: string): number | null {
  const y = text.match(/(\d+).?year/i);
  if (y) return parseInt(y[1], 10);
  const m = text.match(/(\d+)\s*months?/i);
  if (m) return parseInt(m[1], 10) / 12;
  return null;
}

export function detectPerpetualRenewalTrap(model: ContractModel): ContractFinding[] {
  const renewalEvents = model.timelineEvents.filter((e) => e.type === "renewal");
  if (renewalEvents.length === 0) return [];

  let factors = 0;

  // Auto-renewal present
  factors++;

  // Term > 1 year
  const allText = model.sections.map((s) => s.bodyText).join(" ");
  const years = extractYears(allText);
  if (years !== null && years > 1) factors++;

  // Notice < 60 days
  const noticeObls = model.obligations.filter((o) =>
    /\bnotice\b/i.test(o.description) && /\b(terminat|renew|cancel)/i.test(o.description)
  );
  const noticeDays = noticeObls.length > 0
    ? extractDays(noticeObls[0].description)
    : null;
  if (noticeDays !== null && noticeDays < 60) factors++;

  // Buried clause (not in a dedicated renewal section)
  const renewalSection = model.sections.find((s) =>
    /\b(renewal|term)\b/i.test(s.title)
  );
  if (!renewalSection) factors++;

  if (factors < 3) return [];

  const anchor = renewalEvents[0];
  return [{
    code: "CONTRACT_PERPETUAL_RENEWAL_TRAP",
    severity: factors >= 4 ? "CRITICAL" : "HIGH",
    severity_raw: factors >= 4 ? 9 : 7,
    why: `Perpetual renewal trap: ${factors}/4 factors present — auto-renewal${years && years > 1 ? `, ${years}yr term` : ""}${noticeDays !== null && noticeDays < 60 ? `, ${noticeDays}-day notice` : ""}${!renewalSection ? ", buried clause" : ""}.`,
    evidence: [anchor.description],
    tags: ["super", "temporal", "renewal"],
    occurrences: [{
      id: `perp-renewal-${anchor.id}`,
      start: anchor.sourceSpan.start,
      end: anchor.sourceSpan.end,
      text: anchor.sourceSpan.text,
    }],
    contractCategory: "super",
  }];
}
