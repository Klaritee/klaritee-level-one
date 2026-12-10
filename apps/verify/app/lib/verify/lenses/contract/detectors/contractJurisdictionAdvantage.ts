// CONTRACT_JURISDICTION_ADVANTAGE (Super)
// Dispute resolution in drafting party's jurisdiction with no carve-outs.
// Combined with arbitration-only and no appeal = HIGH.

import type { ContractModel, ContractFinding } from "../types";

const JURISDICTION =
  /\b(jurisdiction|governing\s+law|venue|forum|courts?\s+of|laws?\s+of\s+the\s+state)\b/i;

const ARBITRATION_ONLY =
  /\b(binding\s+arbitration|shall\s+be\s+(?:resolved|settled)\s+(?:by|through)\s+arbitration|arbitration\s+shall\s+be\s+(?:the\s+)?(?:sole|exclusive))\b/i;

const NO_APPEAL =
  /\b(final\s+and\s+binding|no\s+appeal|not\s+(?:be\s+)?subject\s+to\s+appeal|waive\s+(?:the\s+)?right\s+to\s+appeal)\b/i;

const CARVEOUT =
  /\b(injunctive\s+relief|remote\s+(?:participation|attendance)|video\s+(?:conference|hearing)|either\s+party\s+may\s+seek)\b/i;

export function detectJurisdictionAdvantage(model: ContractModel): ContractFinding[] {
  const section = model.sections.find((s) =>
    JURISDICTION.test(s.bodyText) || /\b(dispute|governing|jurisdiction)\b/i.test(s.title)
  );
  if (!section) return [];

  const text = section.bodyText;
  if (!JURISDICTION.test(text)) return [];
  if (CARVEOUT.test(text)) return [];

  const hasArbitrationOnly = ARBITRATION_ONLY.test(text);
  const hasNoAppeal = NO_APPEAL.test(text);

  const severity = hasArbitrationOnly && hasNoAppeal ? "HIGH" : "MED";
  const idx = text.search(JURISDICTION);
  const headingLen = section.sourceSpan.text.length - section.bodyText.length;
  const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);

  return [{
    code: "CONTRACT_JURISDICTION_ADVANTAGE",
    severity,
    severity_raw: severity === "HIGH" ? 7 : 5,
    why: `Dispute resolution requires proceedings in a specific jurisdiction with no carve-outs${hasArbitrationOnly ? ", arbitration-only" : ""}${hasNoAppeal ? ", no appeal right" : ""}.`,
    evidence: [text.slice(Math.max(0, idx - 20), Math.min(text.length, idx + 150))],
    tags: ["super", "structural", "jurisdiction"],
    occurrences: [{
      id: `juris-adv-${section.id}`,
      start: absStart,
      end: absStart + 40,
      text: text.slice(idx, Math.min(text.length, idx + 60)).trim(),
    }],
    contractCategory: "super",
  }];
}
