// Crane & Shoree - phrase batch 6: warranties/disclaimers and indemnification
// vocabulary from the KLR-VCT-QA-006 external-extraction reconciliation (TC-06).
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. "professional and workmanlike manner" is kept distinct from the
// existing "workmanlike manner" entry as a recognized longer services warranty.

import type { ContractTermEntry } from "../types";

export const phraseBatch6WarrantiesIndemnity: readonly ContractTermEntry[] = [
  // ── Warranties and disclaimers (candidates 73-78, priorities 554-559) ─────
  {
    termId: "CS_TERM_PROFESSIONAL_AND_WORKMANLIKE_MANNER",
    canonicalTerm: "professional and workmanlike manner",
    aliases: [
      { aliasId: "CS_ALIAS_PROFESSIONAL_AND_WORKMANLIKE_MANNER_BASE", text: "professional and workmanlike manner", matchMode: "EXACT_PHRASE" },
    ],
    category: "WARRANTIES_AND_DISCLAIMERS",
    technicalDefinition: "A services-warranty standard requiring work to be performed competently and to accepted professional norms.",
    plainDefinition: "The work will be done competently, the way a professional should.",
    whyItMatters: "This is the core promise in most services warranties, so it sets the bar the provider must clear. What counts as the remedy when work falls short, and how long you have to complain, decide whether the promise has teeth.",
    inspectNearby: ["workmanlike manner", "generally accepted industry standards", "documentation", "sole remedy"],
    matchPriority: 554,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_TIME_BOMB",
    canonicalTerm: "time bomb",
    aliases: [
      { aliasId: "CS_ALIAS_TIME_BOMB_BASE", text: "time bomb", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_TIME_BOMBS_PLURAL", text: "time bombs", matchMode: "EXACT_PHRASE" },
    ],
    category: "WARRANTIES_AND_DISCLAIMERS",
    technicalDefinition: "Software code designed to disable or damage functionality at a set time or condition, commonly warranted against.",
    plainDefinition: "Hidden code set to break the software at a certain time, not an explosive.",
    whyItMatters: "Vendors usually warrant that the software contains no time bomb, promising it will not self-disable on a trigger. Check whether the clause carves out legitimate license-enforcement locks, which can look similar.",
    inspectNearby: ["trojan horse", "harmful or malicious code", "disabling code", "no viruses"],
    matchPriority: 555,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_TROJAN_HORSE",
    canonicalTerm: "trojan horse",
    aliases: [
      { aliasId: "CS_ALIAS_TROJAN_HORSE_BASE", text: "trojan horse", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_TROJAN_HORSES_PLURAL", text: "trojan horses", matchMode: "EXACT_PHRASE" },
    ],
    category: "WARRANTIES_AND_DISCLAIMERS",
    technicalDefinition: "Malicious code disguised as legitimate software, commonly listed among the harmful code a party warrants against.",
    plainDefinition: "Malware hidden inside something that looks safe.",
    whyItMatters: "This term usually appears in a no-malicious-code warranty alongside viruses and time bombs. Its presence widens what the provider promises the software is free of, so note what the list does and does not include.",
    inspectNearby: ["time bomb", "harmful or malicious code", "no viruses", "disabling code"],
    matchPriority: 556,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_HARMFUL_OR_MALICIOUS_CODE",
    canonicalTerm: "harmful or malicious code",
    aliases: [
      { aliasId: "CS_ALIAS_HARMFUL_OR_MALICIOUS_CODE_BASE", text: "harmful or malicious code", matchMode: "EXACT_PHRASE" },
    ],
    category: "WARRANTIES_AND_DISCLAIMERS",
    technicalDefinition: "A category covering viruses, worms, and similar damaging software that a party warrants against.",
    plainDefinition: "The umbrella term for viruses and other damaging code.",
    whyItMatters: "This phrase is often the catch-all in a no-malware warranty, backing up the specific named threats. How broadly it is defined decides how much the provider actually promises the software is clean of.",
    inspectNearby: ["trojan horse", "time bomb", "no viruses", "disabling code"],
    matchPriority: 557,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_DISCLAIMS_ALL_WARRANTIES",
    canonicalTerm: "disclaims all warranties",
    aliases: [
      { aliasId: "CS_ALIAS_DISCLAIMS_ALL_WARRANTIES_BASE", text: "disclaims all warranties", matchMode: "EXACT_PHRASE" },
    ],
    category: "WARRANTIES_AND_DISCLAIMERS",
    technicalDefinition: "Language attempting to remove warranty obligations except those the contract expressly preserves.",
    plainDefinition: "The provider is trying to strip away promises about the product.",
    whyItMatters: "This is the sweep that clears out implied and unstated warranties, leaving you only what is written down. Read what express warranties survive it, because after this phrase they are usually all you have.",
    inspectNearby: ["implied warranties", "as is", "express warranties", "sole remedy"],
    matchPriority: 558,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_IMPLIED_WARRANTIES",
    canonicalTerm: "implied warranties",
    aliases: [
      { aliasId: "CS_ALIAS_IMPLIED_WARRANTIES_BASE", text: "implied warranties", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_IMPLIED_WARRANTY_SINGULAR", text: "implied warranty", matchMode: "EXACT_PHRASE" },
    ],
    category: "WARRANTIES_AND_DISCLAIMERS",
    technicalDefinition: "Warranties that the law reads into a deal by default, such as merchantability or fitness, which contracts often disclaim.",
    plainDefinition: "The background promises the law adds on its own, unless the contract removes them.",
    whyItMatters: "These are the protections you get without asking, like the product being fit for its ordinary purpose. Disclaimers usually target them by name, so read whether they are removed and what is left in their place.",
    inspectNearby: ["disclaims all warranties", "merchantability", "fitness for a particular purpose", "as is"],
    matchPriority: 559,
    enabled: true,
    version: "1.0.0",
  },

  // ── Indemnification (candidates 79-80, priorities 560-561) ────────────────
  {
    termId: "CS_TERM_DEFEND",
    canonicalTerm: "defend",
    aliases: [
      { aliasId: "CS_ALIAS_DEFEND_BASE", text: "defend", matchMode: "BOUNDARY_TERM" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "A duty to manage and fund the legal defense of a covered claim, distinct from merely reimbursing losses.",
    plainDefinition: "One side has to run and pay for the legal fight, not just cover the bill later.",
    whyItMatters: "A duty to defend is more valuable than a bare promise to indemnify, because it puts the burden of the lawsuit on the other side from the start. Check who controls the defense and who picks counsel, since that decides who really steers the case.",
    inspectNearby: ["indemnify", "defend, indemnify, and hold harmless", "reasonable cooperation", "sole control of the defense"],
    matchPriority: 560,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_REASONABLE_COOPERATION",
    canonicalTerm: "reasonable cooperation",
    aliases: [
      { aliasId: "CS_ALIAS_REASONABLE_COOPERATION_BASE", text: "reasonable cooperation", matchMode: "EXACT_PHRASE" },
    ],
    category: "INDEMNIFICATION",
    technicalDefinition: "A duty to provide sensible assistance with a claim, investigation, audit, or defense.",
    plainDefinition: "You have to pitch in and help, within reason.",
    whyItMatters: "This is usually the price of being defended or covered: you must help the other side handle the claim. What that help costs you, and who pays for it, is worth reading, since unbounded cooperation can get expensive.",
    inspectNearby: ["defend", "sole control of the defense", "at its own expense", "protective order"],
    matchPriority: 561,
    enabled: true,
    version: "1.0.0",
  },
];
