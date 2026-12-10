// CONTRACT_INDEMNITY_ASYMMETRY
// Find obligation sentences containing "indemnif".
// If indemnification obligations appear for only one party, flag as HIGH.
// If both parties have them but scope differs materially, flag as MED.

import type { ContractModel, ContractFinding } from "../types";

const BROAD_SCOPE = /\b(any\s+and\s+all|all\s+claims|all\s+losses|any\s+claims|any\s+losses|whatsoever)\b/i;
const NARROW_SCOPE = /\b(direct\s+damages|actual\s+damages|proven\s+losses|to\s+the\s+extent)\b/i;

export function detectIndemnityAsymmetry(
  model: ContractModel
): ContractFinding[] {
  // Find indemnification obligations
  const indemnityObls = model.obligations.filter((o) =>
    /indemnif/i.test(o.description)
  );

  if (indemnityObls.length === 0) return [];

  // Group by obligor
  const byParty = new Map<string, typeof indemnityObls>();
  for (const obl of indemnityObls) {
    const actor = obl.obligor.toLowerCase();
    if (actor === "unknown") continue;
    if (!byParty.has(actor)) byParty.set(actor, []);
    byParty.get(actor)!.push(obl);
  }

  const parties = [...byParty.keys()];

  // Only one party indemnifies → HIGH
  if (parties.length === 1) {
    const anchor = indemnityObls[0];
    return [
      {
        code: "CONTRACT_INDEMNITY_ASYMMETRY",
        severity: "HIGH",
        severity_raw: 7,
        why: `Indemnification obligations exist only for "${parties[0]}" — no reciprocal indemnification found.`,
        evidence: indemnityObls.map((o) => o.description),
        tags: ["liability", "indemnity"],
        occurrences: [
          {
            id: `indem-asym-${anchor.id}`,
            start: anchor.sourceSpan.start,
            end: anchor.sourceSpan.end,
            text: anchor.sourceSpan.text,
          },
        ],
        contractCategory: "liability",
      },
    ];
  }

  // Both parties have indemnification — check scope
  if (parties.length >= 2) {
    const scopes = parties.map((p) => {
      const obls = byParty.get(p)!;
      const text = obls.map((o) => o.description).join(" ");
      return {
        party: p,
        isBroad: BROAD_SCOPE.test(text),
        isNarrow: NARROW_SCOPE.test(text),
      };
    });

    // Material scope difference: one broad, another narrow
    const hasBroad = scopes.some((s) => s.isBroad && !s.isNarrow);
    const hasNarrow = scopes.some((s) => s.isNarrow && !s.isBroad);

    if (hasBroad && hasNarrow) {
      const anchor = indemnityObls[0];
      const broadParty = scopes.find((s) => s.isBroad)!.party;
      const narrowParty = scopes.find((s) => s.isNarrow)!.party;

      return [
        {
          code: "CONTRACT_INDEMNITY_ASYMMETRY",
          severity: "MED",
          severity_raw: 5,
          why: `Indemnification scope imbalance: "${broadParty}" has broad scope ("any and all") while "${narrowParty}" has narrow scope.`,
          evidence: indemnityObls.map((o) => o.description),
          tags: ["liability", "indemnity"],
          occurrences: [
            {
              id: `indem-scope-${anchor.id}`,
              start: anchor.sourceSpan.start,
              end: anchor.sourceSpan.end,
              text: anchor.sourceSpan.text,
            },
          ],
          contractCategory: "liability",
        },
      ];
    }
  }

  return [];
}
