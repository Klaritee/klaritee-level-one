// CONTRACT_INDEMNITY_EXPLOSION (Super)
// Broad indemnity + uncapped + third-party claims + defense costs.
// All four = CRITICAL. Three = HIGH.

import type { ContractModel, ContractFinding } from "../types";

const BROAD = /\b(any\s+and\s+all|arising\s+out\s+of\s+or\s+relating\s+to)\b/i;
const THIRD_PARTY = /\b(third.?party\s+claim|claim\s+by\s+(?:any\s+)?third.?part)/i;
const DEFENSE_COSTS = /\b(defense\s+costs?|attorneys?\s+fees?|costs?\s+of\s+defense|reasonable\s+(?:legal\s+)?fees)\b/i;

export function detectIndemnityExplosion(model: ContractModel): ContractFinding[] {
  const indemnityObls = model.obligations.filter((o) => /indemnif/i.test(o.description));
  if (indemnityObls.length === 0) return [];

  const allText = indemnityObls.map((o) => o.description).join(" ");
  const hasCap = model.economics.some((e) => e.type === "cap");

  let factors = 0;
  if (BROAD.test(allText)) factors++;
  if (!hasCap) factors++;
  if (THIRD_PARTY.test(allText)) factors++;
  if (DEFENSE_COSTS.test(allText)) factors++;

  if (factors < 3) return [];

  const anchor = indemnityObls[0];
  return [{
    code: "CONTRACT_INDEMNITY_EXPLOSION",
    severity: factors >= 4 ? "CRITICAL" : "HIGH",
    severity_raw: factors >= 4 ? 9 : 7,
    why: `Indemnity explosion risk: ${factors}/4 factors present (broad scope, ${!hasCap ? "uncapped" : "capped"}, ${THIRD_PARTY.test(allText) ? "third-party claims" : "no third-party"}, ${DEFENSE_COSTS.test(allText) ? "defense costs" : "no defense costs"}).`,
    evidence: indemnityObls.map((o) => o.description).slice(0, 3),
    tags: ["super", "liability", "indemnity"],
    occurrences: [{
      id: `indem-explosion-${anchor.id}`,
      start: anchor.sourceSpan.start,
      end: anchor.sourceSpan.end,
      text: anchor.sourceSpan.text,
    }],
    contractCategory: "super",
  }];
}
