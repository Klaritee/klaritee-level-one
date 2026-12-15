// Crane & Shoree - phrase batch 7: intellectual-property, boilerplate,
// term/renewal, and contract-basics qualifier phrases (operational landmines).
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. Only complete phrases are registered; bare qualifiers (revocable,
// reasonable, generally) are never registered on their own.

import type { ContractTermEntry } from "../types";

export const phraseBatch7GeneralContract: readonly ContractTermEntry[] = [
  // ── Intellectual property (priority 590) ──────────────────────────────────
  {
    termId: "CS_TERM_REVOCABLE_RIGHT_TO_ACCESS",
    canonicalTerm: "revocable right to access",
    aliases: [
      { aliasId: "CS_ALIAS_REVOCABLE_RIGHT_TO_ACCESS_BASE", text: "revocable right to access", matchMode: "EXACT_PHRASE" },
    ],
    category: "INTELLECTUAL_PROPERTY",
    technicalDefinition: "An access right that may be withdrawn under the conditions stated in the agreement.",
    plainDefinition: "You may use it now, but they keep the power to take that access away.",
    whyItMatters: "A revocable right can disappear after suspension, breach, nonpayment, or another trigger. Read who can revoke it, when, and whether any notice or cure period stands between you and losing access.",
    inspectNearby: ["subscription right", "suspension", "termination", "non-exclusive", "non-transferable"],
    matchPriority: 590,
    enabled: true,
    version: "1.0.0",
  },

  // ── Boilerplate and interpretation (priorities 597-599) ───────────────────
  {
    termId: "CS_TERM_REASONABLE_CONTROL",
    canonicalTerm: "reasonable control",
    aliases: [
      { aliasId: "CS_ALIAS_REASONABLE_CONTROL_BASE", text: "reasonable control", matchMode: "EXACT_PHRASE" },
    ],
    category: "BOILERPLATE_AND_INTERPRETATION",
    technicalDefinition: "A qualifier describing matters a party could reasonably prevent, manage, or influence.",
    plainDefinition: "Things the party could realistically control.",
    whyItMatters: "Force-majeure and excuse clauses often turn on whether an event was beyond reasonable control, and that boundary decides whether nonperformance is excused. Check whether subcontractor or vendor failures are treated as inside or outside it.",
    inspectNearby: ["beyond its reasonable control", "force majeure", "subcontractors", "internet failures", "mitigation"],
    matchPriority: 597,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_REMAINING_PROVISIONS",
    canonicalTerm: "remaining provisions",
    aliases: [
      { aliasId: "CS_ALIAS_REMAINING_PROVISIONS_BASE", text: "remaining provisions", matchMode: "EXACT_PHRASE" },
    ],
    category: "BOILERPLATE_AND_INTERPRETATION",
    technicalDefinition: "The parts of the agreement that continue after one provision is removed, invalidated, or modified.",
    plainDefinition: "Everything else in the contract that stays alive.",
    whyItMatters: "This is part of the severability mechanism: one invalid clause may be cut back while the rest of the agreement keeps its force. Check how far a struck provision is trimmed and what continues around it.",
    inspectNearby: ["severability", "invalid", "modified to the minimum extent necessary", "full force and effect", "blue pencil"],
    matchPriority: 598,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_GENERALLY_AVAILABLE",
    canonicalTerm: "generally available",
    aliases: [
      { aliasId: "CS_ALIAS_GENERALLY_AVAILABLE_BASE", text: "generally available", matchMode: "EXACT_PHRASE" },
    ],
    category: "BOILERPLATE_AND_INTERPRETATION",
    technicalDefinition: "A qualifier indicating that a product, document, feature, or information is ordinarily made available to customers or the public.",
    plainDefinition: "Normally available, not necessarily promised to you forever.",
    whyItMatters: "The phrase may define documentation, product features, updates, or public information, and it can quietly exclude private, beta, custom, or discontinued material. Check what it scopes in and what it leaves out.",
    inspectNearby: ["documentation", "updates", "public information", "standard offering", "product changes"],
    matchPriority: 599,
    enabled: true,
    version: "1.0.0",
  },

  // ── Term and renewal (priority 600) ───────────────────────────────────────
  {
    termId: "CS_TERM_IMMEDIATELY_PRECEDING_TERM",
    canonicalTerm: "immediately preceding term",
    aliases: [
      { aliasId: "CS_ALIAS_IMMEDIATELY_PRECEDING_TERM_BASE", text: "immediately preceding term", matchMode: "EXACT_PHRASE" },
    ],
    category: "TERM_AND_RENEWAL",
    technicalDefinition: "The contract period directly before the current or renewal period.",
    plainDefinition: "The term that came right before this one.",
    whyItMatters: "Price increases, fees, notice periods, and comparisons may be calculated against the immediately preceding term, so this phrase decides which historical period controls the number. Track what is measured from it.",
    inspectNearby: ["renewal term", "then-current term", "fee increase", "pricing", "notice deadline"],
    matchPriority: 600,
    enabled: true,
    version: "1.0.0",
  },

  // ── Contract basics (priority 619) ────────────────────────────────────────
  {
    termId: "CS_TERM_TECHNICAL_SPECIFICATIONS",
    canonicalTerm: "technical specifications",
    aliases: [
      { aliasId: "CS_ALIAS_TECHNICAL_SPECIFICATIONS_BASE", text: "technical specifications", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_TECHNICAL_SPECIFICATION_SINGULAR", text: "technical specification", matchMode: "EXACT_PHRASE" },
    ],
    category: "CONTRACT_BASICS",
    technicalDefinition: "Written technical requirements, characteristics, or performance details for a product or service.",
    plainDefinition: "The detailed description of what the product is supposed to do.",
    whyItMatters: "Technical specifications may define whether the service conforms to the deal. If they live outside the signed contract, confirm they are actually incorporated and cannot be changed freely by one side.",
    inspectNearby: ["documentation", "service warranty", "functionality", "order form", "incorporated by reference"],
    matchPriority: 619,
    enabled: true,
    version: "1.0.0",
  },
];
