// CONTRACT_REMEDY_BLOCK (Super)
// Breach defined but exclusive remedy limited to service credits,
// replacement, or re-performance only — no damages pathway.

import type { ContractModel, ContractFinding } from "../types";

const EXCLUSIVE_REMEDY =
  /\b(sole\s+(?:and\s+exclusive\s+)?remedy|exclusive\s+remedy|only\s+remedy)\b/i;

const LIMITED_REMEDIES =
  /\b(service\s+credit|replacement|re-?performance|repair|correction|re-?delivery)\b/i;

const DAMAGES_PATHWAY =
  /\b(damages|monetary\s+(?:relief|compensation)|financial\s+(?:compensation|recovery)|liquidated\s+damages|actual\s+damages)\b/i;

const CREDIT_CAP =
  /\b(credit.*?(?:not\s+(?:to\s+)?exceed|cap(?:ped)?|limited\s+to|maximum))\b/i;

export function detectRemedyBlock(model: ContractModel): ContractFinding[] {
  const allText = model.sections.map((s) => s.bodyText).join(" ");

  if (!EXCLUSIVE_REMEDY.test(allText)) return [];
  if (!LIMITED_REMEDIES.test(allText)) return [];
  if (DAMAGES_PATHWAY.test(allText)) return [];

  const hasCreditCap = CREDIT_CAP.test(allText);

  const section = model.sections.find((s) =>
    EXCLUSIVE_REMEDY.test(s.bodyText)
  );
  if (!section) return [];

  const idx = section.bodyText.search(EXCLUSIVE_REMEDY);
  const headingLen = section.sourceSpan.text.length - section.bodyText.length;
  const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);

  return [{
    code: "CONTRACT_REMEDY_BLOCK",
    severity: hasCreditCap ? "CRITICAL" : "HIGH",
    severity_raw: hasCreditCap ? 9 : 7,
    why: `Exclusive remedy limited to non-monetary relief (service credits, replacement, re-performance) with no damages pathway${hasCreditCap ? " and credits are capped" : ""}.`,
    evidence: [section.bodyText.slice(Math.max(0, idx - 40), Math.min(section.bodyText.length, idx + 120))],
    tags: ["super", "liability", "remedy"],
    occurrences: [{
      id: `remedy-block-${section.id}`,
      start: absStart,
      end: absStart + 60,
      text: section.bodyText.slice(idx, Math.min(section.bodyText.length, idx + 80)).trim(),
    }],
    contractCategory: "super",
  }];
}
