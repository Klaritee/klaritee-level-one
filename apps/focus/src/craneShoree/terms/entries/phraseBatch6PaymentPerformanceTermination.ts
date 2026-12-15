// Crane & Shoree - phrase batch 6: duties, performance, payment, and termination
// vocabulary from the KLR-VCT-QA-006 external-extraction reconciliation (TC-06).
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. "pro-rata basis" is kept distinct from the existing shorter "pro-rata"
// entry as a longer operative phrase; "insolvent" uses BOUNDARY_TERM.

import type { ContractTermEntry } from "../types";

export const phraseBatch6PaymentPerformanceTermination: readonly ContractTermEntry[] = [
  // ── Duties and permissions (candidates 47-50, priorities 528-531) ─────────
  {
    termId: "CS_TERM_SOLELY_RESPONSIBLE",
    canonicalTerm: "solely responsible",
    aliases: [
      { aliasId: "CS_ALIAS_SOLELY_RESPONSIBLE_BASE", text: "solely responsible", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "A phrase placing an obligation entirely on one identified party, with no shared responsibility.",
    plainDefinition: "This is on you alone, nobody else.",
    whyItMatters: "This phrase quietly shifts full responsibility, and the risk that comes with it, onto one side. Notice what you are made solely responsible for, since it often covers things like your users, your data, or your own setup.",
    inspectNearby: ["authorized user", "network connectivity", "account credentials", "customer responsibility"],
    matchPriority: 528,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_NETWORK_CONNECTIVITY",
    canonicalTerm: "network connectivity",
    aliases: [
      { aliasId: "CS_ALIAS_NETWORK_CONNECTIVITY_BASE", text: "network connectivity", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "The network connection needed to reach the service, often made the customer's responsibility.",
    plainDefinition: "The internet or network link you need to get to the product.",
    whyItMatters: "Contracts routinely put connectivity on you and exclude it from uptime and support promises. That means outages on your side, or between you and the service, usually will not count against the provider.",
    inspectNearby: ["solely responsible", "monthly uptime percentage", "exclusions", "customer responsibility"],
    matchPriority: 529,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_THIRD_PARTY_SOFTWARE",
    canonicalTerm: "third-party software",
    aliases: [
      { aliasId: "CS_ALIAS_THIRD_PARTY_SOFTWARE_HYPHEN", text: "third-party software", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_THIRD_PARTY_SOFTWARE_SPACED", text: "third party software", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "Software supplied by someone other than the provider, often governed by separate terms and disclaimers.",
    plainDefinition: "Software from another company that comes bundled or required.",
    whyItMatters: "Third-party software usually carries its own license and its own disclaimers, which the provider often refuses to stand behind. Check whose terms govern it and whether the provider's warranties and indemnities exclude it.",
    inspectNearby: ["licensors", "open source software", "disclaims all warranties", "pass-through terms"],
    matchPriority: 530,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_AUTHORITY_TO_BIND",
    canonicalTerm: "authority to bind",
    aliases: [
      { aliasId: "CS_ALIAS_AUTHORITY_TO_BIND_BASE", text: "authority to bind", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "The power of a person to legally commit another person or organization to obligations.",
    plainDefinition: "The power to sign and make the company legally on the hook.",
    whyItMatters: "This phrase usually appears where each side promises its signer can actually bind the company. If the person lacks that authority, the deal, or a change to it, may not hold, so it matters who signs and what they can commit to.",
    inspectNearby: ["authorized representative", "necessary corporate action", "execution and delivery", "duly authorized"],
    matchPriority: 531,
    enabled: true,
    version: "1.0.0",
  },

  // ── Performance standards (candidates 51-53, priorities 532-534) ──────────
  {
    termId: "CS_TERM_MONTHLY_UPTIME_PERCENTAGE",
    canonicalTerm: "monthly uptime percentage",
    aliases: [
      { aliasId: "CS_ALIAS_MONTHLY_UPTIME_PERCENTAGE_BASE", text: "monthly uptime percentage", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "The monthly availability figure used to measure a service-level commitment.",
    plainDefinition: "The percentage of the month the service is supposed to be up.",
    whyItMatters: "This number is the heart of an uptime promise, but the exclusions around it decide what it really means. Look at what downtime is left out of the math, such as maintenance windows, since those carve-outs can hollow out the figure.",
    inspectNearby: ["emergency maintenance", "service credits", "scheduled maintenance", "network connectivity"],
    matchPriority: 532,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_EMERGENCY_MAINTENANCE",
    canonicalTerm: "emergency maintenance",
    aliases: [
      { aliasId: "CS_ALIAS_EMERGENCY_MAINTENANCE_BASE", text: "emergency maintenance", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "Unplanned urgent maintenance that may be excluded from uptime calculations.",
    plainDefinition: "Sudden, urgent maintenance that was not on the schedule.",
    whyItMatters: "Downtime labeled emergency maintenance is usually excluded from the uptime commitment, and the provider often decides when it applies. Check how it is defined and whether there are any limits, since a loose definition can excuse a lot of outages.",
    inspectNearby: ["monthly uptime percentage", "scheduled maintenance", "service credits", "exclusions"],
    matchPriority: 533,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_TECHNICAL_SUPPORT",
    canonicalTerm: "technical support",
    aliases: [
      { aliasId: "CS_ALIAS_TECHNICAL_SUPPORT_BASE", text: "technical support", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "The assistance service for the product, whose value depends on the plan, hours, and response targets around it.",
    plainDefinition: "The help service when something goes wrong with the product.",
    whyItMatters: "The phrase names the service, but the surrounding plan is what determines whether it is worth much. Read the hours, response targets, channels, and exclusions, since technical support alone tells you little about what you will actually get.",
    inspectNearby: ["service level agreement", "response time", "support hours", "exclusions"],
    matchPriority: 534,
    enabled: true,
    version: "1.0.0",
  },

  // ── Payment and fees (candidates 54-57, priorities 535-538) ───────────────
  {
    termId: "CS_TERM_INVOICE_DATE",
    canonicalTerm: "invoice date",
    aliases: [
      { aliasId: "CS_ALIAS_INVOICE_DATE_BASE", text: "invoice date", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "The date on an invoice, often the point from which a payment period runs.",
    plainDefinition: "The date printed on the bill, which usually starts the payment clock.",
    whyItMatters: "Payment deadlines often run from the invoice date rather than from when you receive it, which can quietly shorten your window. Check whether the clock starts at invoice date or at receipt, since a mailing delay is then your problem.",
    inspectNearby: ["net 30", "due and payable", "late fees", "then-current list price"],
    matchPriority: 535,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_THEN_CURRENT_LIST_PRICE",
    canonicalTerm: "then-current list price",
    aliases: [
      { aliasId: "CS_ALIAS_THEN_CURRENT_LIST_PRICE_HYPHEN", text: "then-current list price", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_THEN_CURRENT_LIST_PRICE_SPACED", text: "then current list price", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "A price set by the provider's price list in effect at the relevant future time, rather than a fixed number.",
    plainDefinition: "Whatever the provider is charging on its price list at that later date.",
    whyItMatters: "This phrase lets the price move, usually at renewal, and usually upward, since it is whatever the list says then. Look for any cap on increases or notice requirement, because without one the future cost is open-ended.",
    inspectNearby: ["renewal", "price increase", "invoice date", "auto-renewal"],
    matchPriority: 536,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_PRO_RATA_BASIS",
    canonicalTerm: "pro-rata basis",
    aliases: [
      { aliasId: "CS_ALIAS_PRO_RATA_BASIS_HYPHEN", text: "pro-rata basis", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_PRO_RATA_BASIS_SPACED", text: "pro rata basis", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "A method of splitting an amount in proportion to time, usage, or share, rather than in full.",
    plainDefinition: "Split it proportionally, by the share that actually applies.",
    whyItMatters: "Whether something is handled on a pro-rata basis decides if a mid-term change gives you a partial credit or nothing at all. Look at what it applies to, since the same word can mean a fair refund or just a proportional charge.",
    inspectNearby: ["pro-rata", "refund", "credit", "true-up"],
    matchPriority: 537,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_NO_ADDITIONAL_CHARGE",
    canonicalTerm: "no additional charge",
    aliases: [
      { aliasId: "CS_ALIAS_NO_ADDITIONAL_CHARGE_BASE", text: "no additional charge", matchMode: "EXACT_PHRASE" },
    ],
    category: "PAYMENT_AND_FEES",
    technicalDefinition: "A phrase stating that a described action is performed without charging a further fee.",
    plainDefinition: "You will not be billed extra for this.",
    whyItMatters: "This phrase promises something is included, but the promise is only as wide as what it attaches to. Read exactly which service is covered at no additional charge, since anything outside that line can still cost you.",
    inspectNearby: ["included", "fees", "overage", "then-current list price"],
    matchPriority: 538,
    enabled: true,
    version: "1.0.0",
  },

  // ── Termination (candidates 58-59, priorities 539-540) ────────────────────
  {
    termId: "CS_TERM_INSOLVENT",
    canonicalTerm: "insolvent",
    aliases: [
      { aliasId: "CS_ALIAS_INSOLVENT_BASE", text: "insolvent", matchMode: "BOUNDARY_TERM" },
    ],
    category: "TERMINATION",
    technicalDefinition: "A condition in which a party cannot meet its financial obligations as they become due, subject to the contract and applicable law.",
    plainDefinition: "Cannot pay the bills as they come due.",
    whyItMatters: "Becoming insolvent is a common trigger that lets the other side terminate, sometimes immediately. Check what events count and whether termination is automatic, since this clause can end the deal the moment finances slip.",
    inspectNearby: ["receiver appointed", "bankruptcy", "termination for cause", "general assignment for the benefit of creditors"],
    matchPriority: 539,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_RECEIVER_APPOINTED",
    canonicalTerm: "receiver appointed",
    aliases: [
      { aliasId: "CS_ALIAS_RECEIVER_APPOINTED_BASE", text: "receiver appointed", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERMINATION",
    technicalDefinition: "An event in which a court or authority appoints someone to take control of a party's assets or operations.",
    plainDefinition: "A court puts an outsider in charge of the company's assets.",
    whyItMatters: "Like insolvency, this is a standard termination trigger signaling the other side is in serious financial trouble. Read whether it lets the counterparty end the contract or accelerate what is owed, and whether any cure period applies.",
    inspectNearby: ["insolvent", "bankruptcy", "termination for cause", "assignment"],
    matchPriority: 540,
    enabled: true,
    version: "1.0.0",
  },
];
