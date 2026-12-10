// CONTRACT_PAYMENT_FRONTLOAD_RISK (Super)
// Payment of 75%+ due before delivery. 100% upfront with no refund = CRITICAL.

import type { ContractModel, ContractFinding } from "../types";

function parseAmount(s: string | null): number {
  if (!s) return 0;
  const cleaned = s.replace(/[,$]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

const UPFRONT_LANGUAGE =
  /\b(upon\s+(?:execution|signing)|upfront|advance\s+payment|prior\s+to\s+(?:commencement|delivery))\b/i;

const DELIVERY_LANGUAGE =
  /\b(deliver|acceptance|go-?live|completion|commissioning)\b/i;

const SALARY_OR_CONTRIBUTION_CONTEXT =
  /\b(salary|base salary|annual(?:ly)?|bi-?weekly|semi-?monthly|compensation|contribute|contribution|capital contribution|funding|cash funding)\b/i;

export function detectPaymentFrontloadRisk(model: ContractModel): ContractFinding[] {
  const payments = model.economics.filter((e) => e.type === "payment");
  if (payments.length === 0) return [];

  const totalAmount = payments.reduce((sum, p) => sum + parseAmount(p.amount), 0);
  if (totalAmount === 0) return [];

  // Find upfront payments
  const upfrontPayments = payments.filter((p) => {
    const triggerText = (p.trigger || "") + " " + p.sourceSpan.text;
    return UPFRONT_LANGUAGE.test(triggerText) || !DELIVERY_LANGUAGE.test(triggerText);
  });

  if (
    upfrontPayments.length > 0 &&
    upfrontPayments.every((payment) =>
      SALARY_OR_CONTRIBUTION_CONTEXT.test(payment.sourceSpan.text)
    )
  ) {
    return [];
  }

  const upfrontAmount = upfrontPayments.reduce((sum, p) => sum + parseAmount(p.amount), 0);
  const pct = (upfrontAmount / totalAmount) * 100;

  if (pct < 75) return [];

  const hasRefund = model.economics.some((e) => e.type === "credit");
  const isAllUpfront = pct >= 100;

  const anchor = upfrontPayments[0];
  return [{
    code: "CONTRACT_PAYMENT_FRONTLOAD_RISK",
    severity: isAllUpfront && !hasRefund ? "CRITICAL" : "HIGH",
    severity_raw: isAllUpfront && !hasRefund ? 9 : 7,
    why: `${pct.toFixed(0)}% of payment (${upfrontAmount.toLocaleString()}) due before delivery${isAllUpfront && !hasRefund ? " with no refund language" : ""}.`,
    evidence: upfrontPayments.map((p) => p.sourceSpan.text).slice(0, 3),
    tags: ["super", "economic", "payment"],
    occurrences: [{
      id: `frontload-${anchor.id}`,
      start: anchor.sourceSpan.start,
      end: anchor.sourceSpan.end,
      text: anchor.sourceSpan.text,
    }],
    contractCategory: "super",
  }];
}
