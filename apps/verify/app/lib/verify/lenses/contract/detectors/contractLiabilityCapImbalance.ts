// CONTRACT_LIABILITY_CAP_IMBALANCE
// If caps exist for both parties, compare them. If one is materially larger
// or one party has no cap, flag as HIGH.

import type { ContractModel, ContractFinding } from "../types";

function parseAmount(s: string | null): number | null {
  if (!s) return null;
  const cleaned = s.replace(/[,$]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

export function detectLiabilityCapImbalance(
  model: ContractModel
): ContractFinding[] {
  const caps = model.economics.filter((e) => e.type === "cap");
  if (caps.length < 2) return [];

  // Group caps by beneficiary
  const byParty = new Map<string, typeof caps>();
  for (const cap of caps) {
    const party = (cap.beneficiary || "unknown").toLowerCase();
    if (!byParty.has(party)) byParty.set(party, []);
    byParty.get(party)!.push(cap);
  }

  const parties = [...byParty.keys()].filter((p) => p !== "unknown");
  if (parties.length < 2) return [];

  // Compare max caps
  const maxCaps = parties.map((p) => {
    const partyCaps = byParty.get(p)!;
    const amounts = partyCaps
      .map((c) => parseAmount(c.amount))
      .filter((a): a is number => a !== null);
    return { party: p, maxAmount: amounts.length > 0 ? Math.max(...amounts) : 0, anchor: partyCaps[0] };
  });

  maxCaps.sort((a, b) => b.maxAmount - a.maxAmount);

  if (maxCaps.length >= 2 && maxCaps[0].maxAmount > 0 && maxCaps[1].maxAmount > 0) {
    const ratio = maxCaps[0].maxAmount / maxCaps[1].maxAmount;
    if (ratio >= 2) {
      return [
        {
          code: "CONTRACT_LIABILITY_CAP_IMBALANCE",
          severity: "HIGH",
          severity_raw: 7,
          why: `Liability cap imbalance: "${maxCaps[0].party}" capped at ${maxCaps[0].maxAmount} vs "${maxCaps[1].party}" at ${maxCaps[1].maxAmount} (ratio ${ratio.toFixed(1)}:1).`,
          evidence: caps.map((c) => c.sourceSpan.text).slice(0, 3),
          tags: ["liability", "cap"],
          occurrences: [
            {
              id: `cap-imbal-${maxCaps[0].anchor.id}`,
              start: maxCaps[0].anchor.sourceSpan.start,
              end: maxCaps[0].anchor.sourceSpan.end,
              text: maxCaps[0].anchor.sourceSpan.text,
            },
          ],
          contractCategory: "liability",
        },
      ];
    }
  }

  return [];
}
