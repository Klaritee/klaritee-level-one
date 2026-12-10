// CONTRACT_INTERNAL_CONTRADICTION
// Scan obligations and economic terms for the same actor + same subject
// + opposite or incompatible outcome across different sections.

import type { ContractModel, ContractFinding } from "../types";

const NEGATION_PAIRS: [RegExp, RegExp][] = [
  [/\bshall\b/i, /\bshall\s+not\b/i],
  [/\bmust\b/i, /\bmust\s+not\b/i],
  [/\brequired\s+to\b/i, /\bnot\s+required\s+to\b/i],
  [/\bexclusive\b/i, /\bnon-?exclusive\b/i],
  [/\btransferable\b/i, /\bnon-?transferable\b/i],
  [/\brefundable\b/i, /\bnon-?refundable\b/i],
];

function extractSubject(text: string): string {
  // Simplistic: extract first noun phrase after the modal
  const m = text.match(
    /\b(?:shall|must|will|agrees?\s+to)\s+(?:not\s+)?(\w+(?:\s+\w+){0,3})/i
  );
  return m ? m[1].toLowerCase().trim() : "";
}

export function detectInternalContradiction(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < model.obligations.length; i++) {
    for (let j = i + 1; j < model.obligations.length; j++) {
      const a = model.obligations[i];
      const b = model.obligations[j];

      // Same actor
      if (
        a.obligor.toLowerCase() !== b.obligor.toLowerCase() ||
        a.obligor === "unknown"
      )
        continue;

      // Check for negation pairs
      for (const [pos, neg] of NEGATION_PAIRS) {
        const aPos = pos.test(a.description) && !neg.test(a.description);
        const aNeg = neg.test(a.description);
        const bPos = pos.test(b.description) && !neg.test(b.description);
        const bNeg = neg.test(b.description);

        if ((aPos && bNeg) || (aNeg && bPos)) {
          // Check subject overlap
          const subA = extractSubject(a.description);
          const subB = extractSubject(b.description);
          if (subA && subB && subA === subB) {
            const key = `${a.id}-${b.id}`;
            if (seen.has(key)) continue;
            seen.add(key);

            findings.push({
              code: "CONTRACT_INTERNAL_CONTRADICTION",
              severity: "CRITICAL",
              severity_raw: 9,
              why: `Contradictory obligations for "${a.obligor}": one requires "${subA}" while another prohibits it.`,
              evidence: [a.description, b.description],
              tags: ["structural", "contradiction"],
              occurrences: [
                {
                  id: `contra-${a.id}`,
                  start: a.sourceSpan.start,
                  end: a.sourceSpan.end,
                  text: a.sourceSpan.text,
                },
                {
                  id: `contra-${b.id}`,
                  start: b.sourceSpan.start,
                  end: b.sourceSpan.end,
                  text: b.sourceSpan.text,
                },
              ],
              contractCategory: "structural",
            });
          }
        }
      }
    }
  }

  return findings;
}
