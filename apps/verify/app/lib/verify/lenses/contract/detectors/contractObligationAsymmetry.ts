// CONTRACT_OBLIGATION_ASYMMETRY
// Count obligations per party. If ratio exceeds 2:1, flag as HIGH.
// If exceeds 3:1, flag as CRITICAL.

import type { ContractModel, ContractFinding } from "../types";

export function detectObligationAsymmetry(
  model: ContractModel
): ContractFinding[] {
  // Count obligations by obligor (actor)
  const counts = new Map<string, number>();
  for (const obl of model.obligations) {
    const actor = obl.obligor.toLowerCase();
    if (actor === "unknown") continue;
    counts.set(actor, (counts.get(actor) || 0) + 1);
  }

  if (counts.size < 2) return [];

  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const [heaviest, heaviestCount] = sorted[0];
  const [lightest, lightestCount] = sorted[sorted.length - 1];

  if (lightestCount === 0) return [];

  const ratio = heaviestCount / lightestCount;

  if (ratio < 2) return [];

  const severity = ratio >= 3 ? "CRITICAL" : "HIGH";
  const severityRaw = ratio >= 3 ? 9 : 7;

  // Use the first obligation of the heaviest party as the anchor
  const anchor = model.obligations.find(
    (o) => o.obligor.toLowerCase() === heaviest
  );
  if (!anchor) return [];

  return [
    {
      code: "CONTRACT_OBLIGATION_ASYMMETRY",
      severity,
      severity_raw: severityRaw,
      why: `Obligation imbalance: "${heaviest}" has ${heaviestCount} obligations vs "${lightest}" with ${lightestCount} (ratio ${ratio.toFixed(1)}:1).`,
      evidence: [
        `${heaviest}: ${heaviestCount} obligations`,
        `${lightest}: ${lightestCount} obligations`,
      ],
      tags: ["obligation", "asymmetry"],
      occurrences: [
        {
          id: `obl-asym-${anchor.id}`,
          start: anchor.sourceSpan.start,
          end: anchor.sourceSpan.end,
          text: anchor.sourceSpan.text,
        },
      ],
      contractCategory: "obligation",
    },
  ];
}
