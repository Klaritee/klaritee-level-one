// Crane & Shoree - phrase batch 6: contract-basics and notices vocabulary from
// the KLR-VCT-QA-006 external-extraction reconciliation (TC-06).
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. Priorities continue consecutively from the batch-5 maximum (481).

import type { ContractTermEntry } from "../types";

export const phraseBatch6BasicsNotices: readonly ContractTermEntry[] = [
  // ── Contract basics (candidates 1-3, priorities 482-484) ──────────────────
  {
    termId: "CS_TERM_AUTHORIZED_USER",
    canonicalTerm: "authorized user",
    aliases: [
      { aliasId: "CS_ALIAS_AUTHORIZED_USER_BASE", text: "authorized user", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_AUTHORIZED_USERS_PLURAL", text: "authorized users", matchMode: "EXACT_PHRASE" },
    ],
    category: "CONTRACT_BASICS",
    technicalDefinition: "A person permitted to access or use the service under the customer's account, as defined by the agreement.",
    plainDefinition: "Someone the customer lets use the product.",
    whyItMatters: "The customer is often responsible for what every authorized user does, so the definition carries real weight. Whether it reaches contractors, affiliates, agents, or outside personnel decides how far that responsibility stretches.",
    inspectNearby: ["user accounts", "access credentials", "affiliates", "usage limits", "customer responsibility"],
    matchPriority: 482,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_DOCUMENTATION",
    canonicalTerm: "documentation",
    aliases: [
      { aliasId: "CS_ALIAS_DOCUMENTATION_BASE", text: "documentation", matchMode: "BOUNDARY_TERM" },
    ],
    category: "CONTRACT_BASICS",
    technicalDefinition: "The provider's user guides, technical specifications, support materials, or product instructions incorporated into the contract.",
    plainDefinition: "The official product guides and specs the contract points to, not just any paperwork.",
    whyItMatters: "Warranties and service promises are often measured against the documentation, so it quietly sets the standard the product must meet. What counts as documentation, and whether the provider can revise it, decides how firm those promises are.",
    inspectNearby: ["order form", "specifications", "conforms to the documentation", "user guides"],
    matchPriority: 483,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_ORDER_FORM",
    canonicalTerm: "order form",
    aliases: [
      { aliasId: "CS_ALIAS_ORDER_FORM_BASE", text: "order form", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_ORDER_FORMS_PLURAL", text: "order forms", matchMode: "EXACT_PHRASE" },
    ],
    category: "CONTRACT_BASICS",
    technicalDefinition: "The transactional document identifying the purchased services, quantities, term, and price under the agreement.",
    plainDefinition: "The order sheet that says what you bought, how much, for how long, and at what price.",
    whyItMatters: "The order form usually holds the numbers that actually cost you money, while the main agreement holds the rules. When the two disagree, the order-of-precedence clause decides which one wins, so read both together.",
    inspectNearby: ["documentation", "order of precedence", "subscription term", "fees"],
    matchPriority: 484,
    enabled: true,
    version: "1.0.0",
  },

  // ── Notices and timing (candidates 24-28, priorities 505-509) ─────────────
  {
    termId: "CS_TERM_PRIOR_WRITTEN_NOTICE",
    canonicalTerm: "prior written notice",
    aliases: [
      { aliasId: "CS_ALIAS_PRIOR_WRITTEN_NOTICE_BASE", text: "prior written notice", matchMode: "EXACT_PHRASE" },
    ],
    category: "NOTICES_AND_TIMING",
    technicalDefinition: "A requirement that written notice be delivered before the relevant action or deadline takes effect.",
    plainDefinition: "You have to tell the other side in writing before you do the thing.",
    whyItMatters: "This phrase controls timing: acting first and notifying later can breach it. Look for how many days count as prior and how the notice must be delivered, since both decide whether a given notice actually works.",
    inspectNearby: ["written notice", "prior written consent", "advance notice", "deemed given"],
    matchPriority: 505,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_ADVANCE_NOTICE",
    canonicalTerm: "advance notice",
    aliases: [
      { aliasId: "CS_ALIAS_ADVANCE_NOTICE_BASE", text: "advance notice", matchMode: "EXACT_PHRASE" },
    ],
    category: "NOTICES_AND_TIMING",
    technicalDefinition: "A requirement that notice arrive before an event, sometimes without stating exactly how far ahead.",
    plainDefinition: "Give a heads-up before it happens.",
    whyItMatters: "The phrase promises warning but on its own may not say how much, which leaves the deadline arguable. If timing matters, look for a specific number of days attached rather than relying on the phrase alone.",
    inspectNearby: ["prior written notice", "notice period", "renewal", "termination for convenience"],
    matchPriority: 506,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_PERSONAL_DELIVERY",
    canonicalTerm: "personal delivery",
    aliases: [
      { aliasId: "CS_ALIAS_PERSONAL_DELIVERY_BASE", text: "personal delivery", matchMode: "EXACT_PHRASE" },
    ],
    category: "NOTICES_AND_TIMING",
    technicalDefinition: "A permitted method of giving notice by handing it directly to the recipient.",
    plainDefinition: "Delivering the notice by hand, in person.",
    whyItMatters: "Notice clauses usually list which delivery methods count, and personal delivery is often one of them. Using a method that is not on the list can mean the notice never legally landed, so match the method to what the clause allows.",
    inspectNearby: ["nationally recognized overnight courier", "deemed given", "notice address", "certified mail"],
    matchPriority: 507,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_NATIONALLY_RECOGNIZED_OVERNIGHT_COURIER",
    canonicalTerm: "nationally recognized overnight courier",
    aliases: [
      { aliasId: "CS_ALIAS_NATIONALLY_RECOGNIZED_OVERNIGHT_COURIER_BASE", text: "nationally recognized overnight courier", matchMode: "EXACT_PHRASE" },
    ],
    category: "NOTICES_AND_TIMING",
    technicalDefinition: "A permitted notice-delivery method using a well-known overnight delivery service.",
    plainDefinition: "Sending the notice by a major next-day courier.",
    whyItMatters: "This is a common approved way to deliver formal notice, and using it usually sets a clear, provable delivery date. Send by a method the clause does not name, and you risk arguing later about whether notice counted.",
    inspectNearby: ["personal delivery", "deemed given", "notice address", "return receipt"],
    matchPriority: 508,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_DEEMED_GIVEN",
    canonicalTerm: "deemed given",
    aliases: [
      { aliasId: "CS_ALIAS_DEEMED_GIVEN_BASE", text: "deemed given", matchMode: "EXACT_PHRASE" },
    ],
    category: "NOTICES_AND_TIMING",
    technicalDefinition: "Language fixing the point at which notice is legally treated as delivered, whether or not it was actually read.",
    plainDefinition: "The contract picks the moment notice counts as received, even if nobody opened it.",
    whyItMatters: "This is where a deadline really starts running, so it can bite even when the notice sat unread. Check what triggers it, such as courier deposit or a set number of days after sending, because that moment starts your clock.",
    inspectNearby: ["prior written notice", "nationally recognized overnight courier", "notice address", "business days"],
    matchPriority: 509,
    enabled: true,
    version: "1.0.0",
  },
];
