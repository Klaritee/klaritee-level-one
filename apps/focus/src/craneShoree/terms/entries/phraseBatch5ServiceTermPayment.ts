// Crane & Shoree - phrase batch 5: service-level, termination, notice, and
// payment language from the KLR-VCT-QA-005 expansion.
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. The service-levels family has no dedicated category key, so it uses
// PERFORMANCE_STANDARDS, the closest existing category.

import type { ContractTermEntry } from "../types";

export const phraseBatch5ServiceTermPayment: readonly ContractTermEntry[] = [
  // ── Service levels (51-54) ────────────────────────────────────────────────
  {
    termId: "CS_TERM_SERVICE_LEVEL_AGREEMENT",
    canonicalTerm: "service level agreement",
    aliases: [
      { aliasId: "CS_ALIAS_SERVICE_LEVEL_AGREEMENT_BASE", text: "service level agreement", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_SERVICE_LEVEL_AGREEMENT_HYPHEN", text: "service-level agreement", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "The document or section stating measurable service commitments and the remedies for missing them.",
    plainDefinition: "The part of the deal that promises how well the service will run, with consequences if it does not.",
    whyItMatters: "A service level agreement is only as strong as its numbers and its remedy. A high uptime promise paired with a token service credit may not actually protect you. Read the targets and what you get when they are missed.",
    inspectNearby: ["uptime", "service credits", "scheduled maintenance", "response time"],
    matchPriority: 447,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_SCHEDULED_MAINTENANCE",
    canonicalTerm: "scheduled maintenance",
    aliases: [
      { aliasId: "CS_ALIAS_SCHEDULED_MAINTENANCE_BASE", text: "scheduled maintenance", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "Planned downtime that may be excluded from availability or uptime calculations.",
    plainDefinition: "Expected downtime for upkeep, which often does not count against the uptime promise.",
    whyItMatters: "Generous maintenance windows can quietly hollow out an uptime number. If maintenance is broadly defined or loosely scheduled, the real availability you experience can be lower than the headline commitment.",
    inspectNearby: ["uptime", "service level agreement", "maintenance window", "advance notice"],
    matchPriority: 448,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_UPTIME",
    canonicalTerm: "uptime",
    aliases: [
      { aliasId: "CS_ALIAS_UPTIME_BASE", text: "uptime", matchMode: "BOUNDARY_TERM" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "A measure of how often the service is available, usually stated as a percentage over a period.",
    plainDefinition: "How much of the time the service is actually up.",
    whyItMatters: "Uptime headlines can hide a lot: what counts as downtime, what is excluded, and how it is measured. A high percentage with wide exclusions may mean less than a lower one measured strictly.",
    inspectNearby: ["service level agreement", "scheduled maintenance", "service credits", "downtime"],
    matchPriority: 449,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_RESPONSE_TIME",
    canonicalTerm: "response time",
    aliases: [
      { aliasId: "CS_ALIAS_RESPONSE_TIME_BASE", text: "response time", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "A commitment that may refer to support responsiveness or system performance, depending on the contract.",
    plainDefinition: "How fast something responds, though the contract has to say which something.",
    whyItMatters: "Response time can mean how quickly support replies or how quickly the system reacts, and the two are very different promises. Check which one the contract defines, and whether a reply counts even if nothing gets fixed.",
    inspectNearby: ["service level agreement", "support tiers", "resolution time", "uptime"],
    matchPriority: 450,
    enabled: true,
    version: "1.0.0",
  },

  // ── Termination (55-58) ───────────────────────────────────────────────────
  {
    termId: "CS_TERM_GENERAL_ASSIGNMENT_BENEFIT_CREDITORS",
    canonicalTerm: "general assignment for the benefit of creditors",
    aliases: [
      { aliasId: "CS_ALIAS_GENERAL_ASSIGNMENT_BENEFIT_CREDITORS_BASE", text: "general assignment for the benefit of creditors", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERMINATION",
    technicalDefinition: "An insolvency-related event in which a debtor transfers assets to be administered for creditors.",
    plainDefinition: "A struggling company hands its assets over to be shared out among those it owes.",
    whyItMatters: "This is one of the standard triggers in a termination or insolvency clause. Its presence lets the other side act when a party is failing financially, so check what rights it unlocks and how quickly.",
    inspectNearby: ["petition in bankruptcy", "insolvency", "expiration or termination", "for cause"],
    matchPriority: 451,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_EXPIRATION_OR_TERMINATION",
    canonicalTerm: "expiration or termination",
    aliases: [
      { aliasId: "CS_ALIAS_EXPIRATION_OR_TERMINATION_BASE", text: "expiration or termination", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERMINATION",
    technicalDefinition: "A phrase covering the end of an agreement whether it lapses naturally or is ended early.",
    plainDefinition: "However the contract ends, by running out or being cut short, this applies.",
    whyItMatters: "Survival and wind-down obligations often hang on this phrase so they apply either way. Read what continues after expiration or termination, because that is what still binds you once the deal is over.",
    inspectNearby: ["survival", "wind-down", "return of data", "post-termination obligations"],
    matchPriority: 452,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_PETITION_IN_BANKRUPTCY",
    canonicalTerm: "petition in bankruptcy",
    aliases: [
      { aliasId: "CS_ALIAS_PETITION_IN_BANKRUPTCY_BASE", text: "petition in bankruptcy", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERMINATION",
    technicalDefinition: "The filing of, or becoming subject to, a bankruptcy petition, often a trigger for termination or other rights.",
    plainDefinition: "A bankruptcy case is filed by or against a party.",
    whyItMatters: "A bankruptcy filing commonly lets the other side terminate or exercise remedies. Whether the trigger is filing voluntarily, being filed against, and any cure window all shape how fast those rights arrive.",
    inspectNearby: ["general assignment for the benefit of creditors", "insolvency", "for cause", "termination rights"],
    matchPriority: 453,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_FOR_CAUSE",
    canonicalTerm: "for cause",
    aliases: [
      { aliasId: "CS_ALIAS_FOR_CAUSE_BASE", text: "for cause", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERMINATION",
    technicalDefinition: "A basis for exercising a right because of a specified breach, failure, or triggering event.",
    plainDefinition: "Ending or acting because the other side did something that justifies it.",
    whyItMatters: "For cause is usually contrasted with for convenience, and the difference decides whether a reason is required. Check what actually counts as cause, and whether notice and a chance to cure come first.",
    inspectNearby: ["material breach", "cure period", "termination for convenience", "notice"],
    matchPriority: 454,
    enabled: true,
    version: "1.0.0",
  },

  // ── Notices and timing (59) ───────────────────────────────────────────────
  {
    termId: "CS_TERM_WRITTEN_NOTICE",
    canonicalTerm: "written notice",
    aliases: [
      { aliasId: "CS_ALIAS_WRITTEN_NOTICE_BASE", text: "written notice", matchMode: "EXACT_PHRASE" },
    ],
    category: "NOTICES_AND_TIMING",
    technicalDefinition: "A requirement that notice be given in written form rather than only spoken.",
    plainDefinition: "It has to be in writing, not just said out loud.",
    whyItMatters: "Written notice requirements decide whether a warning, objection, or termination actually counts. A phone call may not satisfy them. Check what delivery methods qualify and where notices must be sent.",
    inspectNearby: ["notice period", "prompt written notice", "delivery of notices", "email notice"],
    matchPriority: 455,
    enabled: true,
    version: "1.0.0",
  },

  // ── Payment and fees (60-64) ──────────────────────────────────────────────
  {
    termId: "CS_TERM_PRO_RATA",
    canonicalTerm: "pro-rata",
    aliases: [
      { aliasId: "CS_ALIAS_PRO_RATA_HYPHEN", text: "pro-rata", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_PRO_RATA_SPACED", text: "pro rata", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_PRORATED_VAR", text: "prorated", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "A method of dividing an amount in proportion to time, usage, or share.",
    plainDefinition: "Split proportionally, so you pay or get back only your fair slice.",
    whyItMatters: "Pro-rata usually sounds fair, but the base it is measured against matters. A pro-rata refund of an annual fee is very different depending on whether unused months are actually refundable at all.",
    inspectNearby: ["non-cancelable", "refund", "in advance", "true-up"],
    matchPriority: 456,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_DUE_AND_PAYABLE",
    canonicalTerm: "due and payable",
    aliases: [
      { aliasId: "CS_ALIAS_DUE_AND_PAYABLE_BASE", text: "due and payable", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "A statement that an amount is both owed and ready to be paid, not merely calculated.",
    plainDefinition: "The money is owed now and it is time to pay it.",
    whyItMatters: "Due and payable marks the moment a payment obligation actually bites, which can start interest, late fees, or default. Check what makes an amount due and payable, and whether any notice or grace period applies first.",
    inspectNearby: ["late fees", "interest", "invoice", "in advance"],
    matchPriority: 457,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_NON_CANCELABLE",
    canonicalTerm: "non-cancelable",
    aliases: [
      { aliasId: "CS_ALIAS_NON_CANCELABLE_HYPHEN", text: "non-cancelable", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_NON_CANCELABLE_ONEWORD", text: "noncancelable", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_NON_CANCELLABLE_HYPHEN_GB", text: "non-cancellable", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_NON_CANCELLABLE_ONEWORD_GB", text: "noncancellable", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "A commitment that an order or fee cannot be canceled once made, for its stated term.",
    plainDefinition: "Once you are in, you cannot back out, and you still owe the money.",
    whyItMatters: "Non-cancelable often travels with non-refundable, locking you into paying for the full term even if you stop using the service. If flexibility matters, this is the word that removes it.",
    inspectNearby: ["non-refundable fees", "in advance", "committed term", "early termination"],
    matchPriority: 458,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_IN_ADVANCE",
    canonicalTerm: "in advance",
    aliases: [
      { aliasId: "CS_ALIAS_IN_ADVANCE_BASE", text: "in advance", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "A timing requirement that payment come before the service period, delivery, or performance.",
    plainDefinition: "Pay first, get the service after.",
    whyItMatters: "Paying in advance shifts timing risk onto you, since the money is out the door before the value arrives. Paired with non-cancelable and non-refundable terms, it can mean paying up front for something you may not fully use.",
    inspectNearby: ["non-cancelable", "non-refundable fees", "payment terms", "due and payable"],
    matchPriority: 459,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_GOVERNMENTAL_CHARGES",
    canonicalTerm: "governmental charges",
    aliases: [
      { aliasId: "CS_ALIAS_GOVERNMENTAL_CHARGES_BASE", text: "governmental charges", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "Amounts imposed by government, which may include taxes, levies, duties, or similar charges.",
    plainDefinition: "Government-imposed costs like taxes and duties.",
    whyItMatters: "These clauses usually push governmental charges onto the customer on top of the listed price. Read what is included, since a broad definition can add meaningful cost beyond the fees you thought you agreed to.",
    inspectNearby: ["taxes", "withholding", "fees", "net of taxes"],
    matchPriority: 460,
    enabled: true,
    version: "1.0.0",
  },
];
