// CONTRACT_EVENT_SEQUENCE_FAILURE
// Find payment obligations that precede acceptance, delivery, or testing
// events they logically depend on.

import type { ContractModel, ContractFinding } from "../types";

const PAYMENT_TERMS = /\b(pay|payment|fee|amount\s+due)\b/i;
const DELIVERY_TERMS =
  /\b(deliver|acceptance|testing|inspection|go-?live|commissioning|handover|hand-?off)\b/i;

export function detectEventSequenceFailure(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  // Payment obligations
  const paymentObls = model.obligations.filter((o) =>
    PAYMENT_TERMS.test(o.description)
  );

  // Delivery obligations
  const deliveryObls = model.obligations.filter((o) =>
    DELIVERY_TERMS.test(o.description)
  );

  for (const payment of paymentObls) {
    for (const delivery of deliveryObls) {
      // If payment obligation appears before delivery and has no explicit
      // trigger on delivery
      if (
        payment.sourceSpan.start < delivery.sourceSpan.start &&
        !DELIVERY_TERMS.test(payment.trigger || "")
      ) {
        // Check if the same subject matter is involved
        const paymentActor = payment.obligor.toLowerCase();
        const deliveryActor = delivery.obligor.toLowerCase();

        // Payment by one party should come after delivery by the other
        if (paymentActor !== deliveryActor || paymentActor === "unknown") {
          const isIrrational =
            payment.deadline === null &&
            payment.trigger === null;

          findings.push({
            code: "CONTRACT_EVENT_SEQUENCE_FAILURE",
            severity: isIrrational ? "HIGH" : "MED",
            severity_raw: isIrrational ? 7 : 5,
            why: `Payment obligation appears before corresponding delivery/acceptance event — ${isIrrational ? "impossible" : "commercially irrational"} sequence.`,
            evidence: [payment.description, delivery.description],
            tags: ["temporal", "sequence"],
            occurrences: [
              {
                id: `seq-fail-${payment.id}-${delivery.id}`,
                start: payment.sourceSpan.start,
                end: payment.sourceSpan.end,
                text: payment.sourceSpan.text,
              },
            ],
            contractCategory: "temporal",
          });
        }
      }
    }
  }

  return findings;
}
