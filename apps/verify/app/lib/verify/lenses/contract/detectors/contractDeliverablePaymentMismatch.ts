// CONTRACT_DELIVERABLE_PAYMENT_MISMATCH
// If a payment obligation has no timeline dependency on a delivery or acceptance event, flag as HIGH.

import type { ContractModel, ContractFinding } from "../types";

const DELIVERY_KEYWORDS =
  /\b(deliver|acceptance|receipt|completion|milestone|handoff)\b/i;

export function detectDeliverablePaymentMismatch(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  const paymentTerms = model.economics.filter((e) => e.type === "payment");
  if (paymentTerms.length === 0) return [];

  // Check if any timeline event references delivery/acceptance
  const hasDeliveryEvent = model.timelineEvents.some((e) =>
    DELIVERY_KEYWORDS.test(e.description)
  );

  // Check if any payment trigger references delivery
  const hasDeliveryTrigger = paymentTerms.some(
    (p) => p.trigger && DELIVERY_KEYWORDS.test(p.trigger)
  );

  // If there are payments but no delivery events and no delivery triggers
  if (!hasDeliveryEvent && !hasDeliveryTrigger) {
    for (const payment of paymentTerms) {
      findings.push({
        code: "CONTRACT_DELIVERABLE_PAYMENT_MISMATCH",
        severity: "HIGH",
        severity_raw: 7,
        why: `Payment of ${payment.amount || "unspecified amount"} has no dependency on delivery or acceptance — payment may be required without corresponding deliverable.`,
        evidence: [payment.sourceSpan.text],
        tags: ["economic", "deliverable"],
        occurrences: [
          {
            id: `del-pay-${payment.id}`,
            start: payment.sourceSpan.start,
            end: payment.sourceSpan.end,
            text: payment.sourceSpan.text,
          },
        ],
        contractCategory: "economic",
      });
    }
  }

  return findings;
}
