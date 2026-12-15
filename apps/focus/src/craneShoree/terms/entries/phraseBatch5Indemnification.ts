// Crane & Shoree - phrase batch 5: indemnification language from the
// KLR-VCT-QA-005 expansion.
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. The indemnity triad is a distinct phrase, kept separate from the
// existing single-word "indemnify" entry.

import type { ContractTermEntry } from "../types";

export const phraseBatch5Indemnification: readonly ContractTermEntry[] = [
  {
    termId: "CS_TERM_DEFEND_INDEMNIFY_HOLD_HARMLESS",
    canonicalTerm: "defend, indemnify, and hold harmless",
    aliases: [
      { aliasId: "CS_ALIAS_DEFEND_INDEMNIFY_HOLD_HARMLESS_COMMA", text: "defend, indemnify, and hold harmless", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_DEFEND_INDEMNIFY_HOLD_HARMLESS_PLAIN", text: "defend indemnify and hold harmless", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_DEFEND_INDEMNIFY_HOLD_HARMLESS_NO_SERIAL", text: "defend, indemnify and hold harmless", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_INDEMNIFY_DEFEND_HOLD_HARMLESS_COMMA", text: "indemnify, defend, and hold harmless", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_INDEMNIFY_DEFEND_HOLD_HARMLESS_NO_SERIAL", text: "indemnify, defend and hold harmless", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_INDEMNIFY_DEFEND_HOLD_HARMLESS_PLAIN", text: "indemnify defend and hold harmless", matchMode: "EXACT_PHRASE" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "The standard indemnity triad combining defending a claim, paying covered losses, and protecting from responsibility.",
    plainDefinition: "They will fight the claim, cover the losses, and keep it off your back.",
    whyItMatters: "The three verbs do different jobs, and dropping one changes the protection. Defend covers the cost of the fight, indemnify covers the payout, and hold harmless shields you from liability. Check that all three are actually promised.",
    inspectNearby: ["sole control of the defense", "indemnification", "at its own expense", "prompt written notice"],
    matchPriority: 461,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_SOLE_CONTROL_OF_THE_DEFENSE",
    canonicalTerm: "sole control of the defense",
    aliases: [
      { aliasId: "CS_ALIAS_SOLE_CONTROL_OF_THE_DEFENSE_BASE", text: "sole control of the defense", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_SOLE_CONTROL_OF_THE_DEFENCE_GB", text: "sole control of the defence", matchMode: "EXACT_PHRASE" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "A term giving one party primary authority over litigation strategy and settlement of an indemnified claim.",
    plainDefinition: "The one defending gets to run the case and decide how it settles.",
    whyItMatters: "Sole control can leave you sidelined in a claim about your own product or data, including on settlement terms that affect you. Look for whether you keep any say, such as consent to a settlement that admits fault or binds you.",
    inspectNearby: ["defend, indemnify, and hold harmless", "settlement", "cooperation", "consent to settle"],
    matchPriority: 462,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_PROMPT_WRITTEN_NOTICE",
    canonicalTerm: "prompt written notice",
    aliases: [
      { aliasId: "CS_ALIAS_PROMPT_WRITTEN_NOTICE_BASE", text: "prompt written notice", matchMode: "EXACT_PHRASE" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "A condition requiring the indemnified party to notify the other quickly and in writing about a claim.",
    plainDefinition: "Tell them fast and in writing when a claim shows up.",
    whyItMatters: "Missing or delaying prompt written notice can weaken or cut off indemnity rights, though not every delay defeats them. Note how quickly notice is required and whether harm from late notice is needed before it counts against you.",
    inspectNearby: ["defend, indemnify, and hold harmless", "written notice", "conditions to indemnification", "cooperation"],
    matchPriority: 463,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_AT_ITS_OWN_EXPENSE",
    canonicalTerm: "at its own expense",
    aliases: [
      { aliasId: "CS_ALIAS_AT_ITS_OWN_EXPENSE_BASE", text: "at its own expense", matchMode: "EXACT_PHRASE" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "A phrase placing the cost of a required action on the identified party rather than the other side.",
    plainDefinition: "Whoever this points to has to pay for it themselves.",
    whyItMatters: "Small as it looks, this phrase decides who funds a duty such as defending a claim or fixing a problem. Read which party it attaches to, since it quietly assigns the bill.",
    inspectNearby: ["defend, indemnify, and hold harmless", "sole control of the defense", "costs and expenses", "remediation"],
    matchPriority: 464,
    enabled: true,
    version: "1.0.0",
  },
];
