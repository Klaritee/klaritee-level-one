// CONTRACT_LIABILITY_CAP_EVASION (Super)
// Cap exists but carve-outs cover major risk categories.
// >3 carve-outs = HIGH.

import type { ContractModel, ContractFinding } from "../types";

const CARVEOUT_CATEGORIES = [
  { label: "confidentiality", pattern: /\bconfidential/i },
  { label: "data breach", pattern: /\bdata\s+(?:breach|protection|privacy)/i },
  { label: "indemnity", pattern: /\bindemnif/i },
  { label: "IP", pattern: /\b(?:intellectual\s+property|patent|copyright|trademark|IP\b)/i },
  { label: "gross negligence", pattern: /\b(?:gross\s+negligence|willful\s+misconduct|fraud)\b/i },
];

const CARVEOUT_LANGUAGE = /\b(except\s+for|excluding|carve.?out|shall\s+not\s+apply\s+to|notwithstanding)\b/i;

export function detectLiabilityCapEvasion(model: ContractModel): ContractFinding[] {
  const caps = model.economics.filter((e) => e.type === "cap");
  if (caps.length === 0) return [];

  // Scan all sections for carve-out language near caps
  const allText = model.sections.map((s) => s.bodyText).join(" ");
  if (!CARVEOUT_LANGUAGE.test(allText)) return [];

  const foundCarveouts: string[] = [];
  for (const cat of CARVEOUT_CATEGORIES) {
    if (cat.pattern.test(allText)) foundCarveouts.push(cat.label);
  }

  if (foundCarveouts.length <= 3) return [];

  const anchor = caps[0];
  return [{
    code: "CONTRACT_LIABILITY_CAP_EVASION",
    severity: "HIGH",
    severity_raw: 7,
    why: `Liability cap exists but carve-outs cover ${foundCarveouts.length} major risk categories (${foundCarveouts.join(", ")}). Cap is structurally bypassed.`,
    evidence: [anchor.sourceSpan.text],
    tags: ["super", "liability", "cap"],
    occurrences: [{
      id: `cap-evasion-${anchor.id}`,
      start: anchor.sourceSpan.start,
      end: anchor.sourceSpan.end,
      text: anchor.sourceSpan.text,
    }],
    contractCategory: "super",
  }];
}
