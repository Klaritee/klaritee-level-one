// CONTRACT_TERMINATION_TRAP (Super)
// One party has broad termination. Other has narrow exit.
// Combine with payment acceleration, data return delay, continuation obligations.

import type { ContractModel, ContractFinding } from "../types";

const BROAD_TERM = /\b(for\s+convenience|at\s+any\s+time|without\s+cause)\b/i;
const NARROW_TERM = /\b(for\s+cause|material\s+breach)\b/i;
const PAYMENT_ACCEL = /\b(accelerat|immediately\s+(?:due|payable)|all\s+(?:remaining|outstanding))\b/i;
const DATA_RETURN_DELAY = /\b(\d+\s+(?:days?|months?)\s+(?:to|for)\s+(?:return|transition|data\s+(?:return|migration)))\b/i;
const CONTINUATION = /\b(surviv|continue\s+in\s+(?:force|effect)|shall\s+remain\s+in\s+effect)\b/i;

export function detectTerminationTrap(model: ContractModel): ContractFinding[] {
  const termObls = model.obligations.filter((o) => /\btermina/i.test(o.description));
  if (termObls.length === 0) return [];

  const allTermText = termObls.map((o) => o.description).join(" ");
  const allText = model.sections.map((s) => s.bodyText).join(" ");

  const hasBroad = BROAD_TERM.test(allTermText);
  const hasNarrow = NARROW_TERM.test(allTermText);
  if (!hasBroad || !hasNarrow) return [];

  let factors = 0;
  if (PAYMENT_ACCEL.test(allText)) factors++;
  if (DATA_RETURN_DELAY.test(allText)) factors++;
  if (CONTINUATION.test(allText)) factors++;

  if (factors === 0) return [];

  const anchor = termObls[0];
  return [{
    code: "CONTRACT_TERMINATION_TRAP",
    severity: factors >= 3 ? "CRITICAL" : "HIGH",
    severity_raw: factors >= 3 ? 9 : 7,
    why: `Termination trap: asymmetric exit rights with ${factors} escalating factor(s) — ${PAYMENT_ACCEL.test(allText) ? "payment acceleration, " : ""}${DATA_RETURN_DELAY.test(allText) ? "data return delay, " : ""}${CONTINUATION.test(allText) ? "continuation obligations" : ""}`.replace(/, $/, "."),
    evidence: termObls.map((o) => o.description).slice(0, 3),
    tags: ["super", "obligation", "termination"],
    occurrences: [{
      id: `term-trap-${anchor.id}`,
      start: anchor.sourceSpan.start,
      end: anchor.sourceSpan.end,
      text: anchor.sourceSpan.text,
    }],
    contractCategory: "super",
  }];
}
