// Crane & Shoree - phrase batch 7: termination, warranty, indemnity, liability,
// payment, and remedy qualifier phrases (operational contract landmines).
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. Only complete phrases are registered; bare qualifiers (substantial,
// affected, limited) are never registered on their own.

import type { ContractTermEntry } from "../types";

export const phraseBatch7LiabilityTermination: readonly ContractTermEntry[] = [
  // ── Termination (priorities 608-609) ──────────────────────────────────────
  {
    termId: "CS_TERM_SUBSTANTIAL_PORTION",
    canonicalTerm: "substantial portion",
    aliases: [
      { aliasId: "CS_ALIAS_SUBSTANTIAL_PORTION_BASE", text: "substantial portion", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERMINATION",
    technicalDefinition: "A significant part of assets, operations, or rights, without necessarily stating a percentage.",
    plainDefinition: "A large enough part to matter, though the contract does not say how large.",
    whyItMatters: "The phrase can trigger termination, for example when a receiver controls a substantial portion of assets. The undefined threshold leaves real room for disagreement, so check whether any figure is attached.",
    inspectNearby: ["receiver appointed", "assets", "insolvency", "sale", "termination"],
    matchPriority: 608,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_AFFECTED_SUBSCRIPTION",
    canonicalTerm: "affected subscription",
    aliases: [
      { aliasId: "CS_ALIAS_AFFECTED_SUBSCRIPTION_BASE", text: "affected subscription", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERMINATION",
    technicalDefinition: "The specific subscription impacted by a breach, remedy, termination, or refund.",
    plainDefinition: "Only the subscription tied to the problem.",
    whyItMatters: "This phrase can narrow a remedy or termination right to one product or order form instead of the whole relationship. Check whether your fix is confined to the affected subscription or reaches further.",
    inspectNearby: ["affected service", "order form", "termination", "refund", "nonconformity"],
    matchPriority: 609,
    enabled: true,
    version: "1.0.0",
  },

  // ── Warranties and disclaimers (priority 610) ─────────────────────────────
  {
    termId: "CS_TERM_MAY_CONTAIN_INACCURACIES",
    canonicalTerm: "may contain inaccuracies",
    aliases: [
      { aliasId: "CS_ALIAS_MAY_CONTAIN_INACCURACIES_BASE", text: "may contain inaccuracies", matchMode: "EXACT_PHRASE" },
    ],
    category: "WARRANTIES_AND_DISCLAIMERS",
    technicalDefinition: "A disclaimer that outputs, results, or information may include errors or incorrect statements.",
    plainDefinition: "The result may be wrong.",
    whyItMatters: "The provider is warning up front that accuracy is not guaranteed. Check whether you are also required to review the output and whether any warranty about correctness survives this disclaimer.",
    inspectNearby: ["AI output", "reviewing and validating any output", "error-free", "disclaimer", "reliance"],
    matchPriority: 610,
    enabled: true,
    version: "1.0.0",
  },

  // ── Indemnification (priorities 613-614) ──────────────────────────────────
  {
    termId: "CS_TERM_CLAIM_WOULD_NOT_HAVE_ARISEN",
    canonicalTerm: "claim would not have arisen",
    aliases: [
      { aliasId: "CS_ALIAS_CLAIM_WOULD_NOT_HAVE_ARISEN_BASE", text: "claim would not have arisen", matchMode: "EXACT_PHRASE" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "Causation language excluding coverage where the claim would not exist without a specified act, combination, modification, or use.",
    plainDefinition: "The claim only exists because of the thing they are pointing to.",
    whyItMatters: "This phrase is a common way to pull claims out of indemnity coverage. Trace exactly which conduct is blamed for causing the claim, since that is what decides whether you are still protected.",
    inspectNearby: ["combination", "modification", "customer data", "excluded claims", "indemnity carve-out"],
    matchPriority: 613,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_SERVICE_IN_BREACH",
    canonicalTerm: "service in breach",
    aliases: [
      { aliasId: "CS_ALIAS_SERVICE_IN_BREACH_BASE", text: "service in breach", matchMode: "EXACT_PHRASE" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "Use or operation of the service that violates the agreement.",
    plainDefinition: "Using the service in a way the contract forbids.",
    whyItMatters: "A provider may deny indemnity or other protection when the service was used in breach of the agreement. Check what counts as breach here, since crossing that line can quietly forfeit your coverage.",
    inspectNearby: ["acceptable use policy", "unauthorized use", "indemnity exclusion", "customer responsibility", "third-party claim"],
    matchPriority: 614,
    enabled: true,
    version: "1.0.0",
  },

  // ── Liability caps and risk allocation (priority 615) ─────────────────────
  {
    termId: "CS_TERM_RISE_TO_THE_CLAIM",
    canonicalTerm: "rise to the claim",
    aliases: [
      { aliasId: "CS_ALIAS_RISE_TO_THE_CLAIM_BASE", text: "rise to the claim", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "A timing and causation phrase identifying the event connected to a liability claim.",
    plainDefinition: "The event that caused the claim to exist.",
    whyItMatters: "The date of that event can set the applicable look-back period, the fee base, and the liability cap. Pin down which event the clause points to, because it quietly drives how much can be recovered.",
    inspectNearby: ["event giving rise", "look-back window", "claim date", "fees paid or payable", "aggregate liability"],
    matchPriority: 615,
    enabled: true,
    version: "1.0.0",
  },

  // ── Payment and fees (priorities 616-617) ─────────────────────────────────
  {
    termId: "CS_TERM_PAYMENT_OBLIGATIONS",
    canonicalTerm: "payment obligations",
    aliases: [
      { aliasId: "CS_ALIAS_PAYMENT_OBLIGATIONS_BASE", text: "payment obligations", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_PAYMENT_OBLIGATION_SINGULAR", text: "payment obligation", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "The amounts or payment duties a party is contractually required to satisfy.",
    plainDefinition: "The money the contract says must still be paid.",
    whyItMatters: "Payment obligations are commonly excluded from force majeure, liability caps, and suspension relief, so they can survive even when other duties pause. Check whether they keep running during a dispute or outage.",
    inspectNearby: ["fees", "nonpayment", "suspension", "force majeure", "termination"],
    matchPriority: 616,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_UNUSED_PORTION",
    canonicalTerm: "unused portion",
    aliases: [
      { aliasId: "CS_ALIAS_UNUSED_PORTION_BASE", text: "unused portion", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "The remaining part of a prepaid service period, fee, or subscription that has not been consumed.",
    plainDefinition: "The part you paid for but have not used.",
    whyItMatters: "Refund rights often apply only to the unused portion, so how it is calculated matters. Check the method and whether the underlying fee is otherwise labeled non-refundable, which can shrink the refund to nothing.",
    inspectNearby: ["prepaid fees", "pro-rata", "refund", "termination date", "subscription term"],
    matchPriority: 617,
    enabled: true,
    version: "1.0.0",
  },

  // ── Disputes and remedies (priority 618) ──────────────────────────────────
  {
    termId: "CS_TERM_LIMITED_REMEDY",
    canonicalTerm: "limited remedy",
    aliases: [
      { aliasId: "CS_ALIAS_LIMITED_REMEDY_BASE", text: "limited remedy", matchMode: "EXACT_PHRASE" },
    ],
    category: "DISPUTES_AND_REMEDIES",
    technicalDefinition: "A remedy restricted by type, amount, scope, or conditions.",
    plainDefinition: "A fix with boundaries built around it.",
    whyItMatters: "The contract may offer a remedy that sounds real but is limited to repair, replacement, credit, or refund. Check whether it is the exclusive remedy and what happens if it fails of its essential purpose.",
    inspectNearby: ["exclusive remedy", "sole remedy", "service credits", "failure of essential purpose", "refund"],
    matchPriority: 618,
    enabled: true,
    version: "1.0.0",
  },
];
