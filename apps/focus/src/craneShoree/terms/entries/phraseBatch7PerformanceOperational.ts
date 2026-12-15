// Crane & Shoree - phrase batch 7: performance-standard and duties/permissions
// qualifier phrases (operational contract landmines).
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. Only the complete qualifier phrases are registered; bare qualifiers
// (materially, reasonable, reasonably, commercially, generally) are never
// registered on their own. Priorities continue consecutively from 586.

import type { ContractTermEntry } from "../types";

export const phraseBatch7PerformanceOperational: readonly ContractTermEntry[] = [
  // ── Performance standards (priorities 587-589) ────────────────────────────
  {
    termId: "CS_TERM_MATERIALLY_DECREASE",
    canonicalTerm: "materially decrease",
    aliases: [
      { aliasId: "CS_ALIAS_MATERIALLY_DECREASE_BASE", text: "materially decrease", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "A qualifier allowing some reduction in performance or functionality while prohibiting a reduction the parties would call significant.",
    plainDefinition: "They can reduce it, just not enough that they would call it material.",
    whyItMatters: "The contract may permit gradual or noticeable degradation as long as the provider argues the reduction is not material. That undefined threshold is exactly where the dispute lands, so look for whether material is defined or measured.",
    inspectNearby: ["core functionality", "service levels", "documentation", "notice", "termination rights"],
    matchPriority: 587,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_COMMERCIALLY_REASONABLE",
    canonicalTerm: "commercially reasonable",
    aliases: [
      { aliasId: "CS_ALIAS_COMMERCIALLY_REASONABLE_BASE", text: "commercially reasonable", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "A flexible standard based on what a reasonable business would do under the commercial circumstances.",
    plainDefinition: "Do what a sensible business supposedly would, without saying exactly what that is.",
    whyItMatters: "Both sides can honestly call very different actions commercially reasonable, so the phrase settles little on its own. If the outcome matters, look nearby for named steps, deadlines, staffing, or a measurable result.",
    inspectNearby: ["commercially reasonable efforts", "reasonable efforts", "time period", "service levels", "cure period"],
    matchPriority: 588,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_REASONABLY_PRACTICABLE",
    canonicalTerm: "reasonably practicable",
    aliases: [
      { aliasId: "CS_ALIAS_REASONABLY_PRACTICABLE_BASE", text: "reasonably practicable", matchMode: "EXACT_PHRASE" },
    ],
    category: "PERFORMANCE_STANDARDS",
    technicalDefinition: "A timing or performance qualifier requiring action when it can reasonably be carried out.",
    plainDefinition: "Do it when they say it is realistically possible.",
    whyItMatters: "The phrase sounds prompt but sets no fixed deadline, so the responsible party may treat operational difficulty as a reason to wait. If timing is critical, look for an actual date or hour count nearby.",
    inspectNearby: ["promptly", "without undue delay", "deadline", "force majeure", "resume performance"],
    matchPriority: 589,
    enabled: true,
    version: "1.0.0",
  },

  // ── Duties and permissions (priorities 591-596) ───────────────────────────
  {
    termId: "CS_TERM_OTHERWISE_OBJECTIONABLE",
    canonicalTerm: "otherwise objectionable",
    aliases: [
      { aliasId: "CS_ALIAS_OTHERWISE_OBJECTIONABLE_BASE", text: "otherwise objectionable", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "A catch-all content or conduct restriction reaching material not listed specifically but still treated as unacceptable.",
    plainDefinition: "Anything else they decide is objectionable.",
    whyItMatters: "This phrase stretches a prohibited-content list well beyond its named examples, often leaving the provider broad discretion to decide what qualifies. Check who judges it and what happens, such as suspension or removal, when they do.",
    inspectNearby: ["acceptable use policy", "unlawful material", "defamatory", "harassing", "suspension"],
    matchPriority: 591,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_REASONABLY_NECESSARY",
    canonicalTerm: "reasonably necessary",
    aliases: [
      { aliasId: "CS_ALIAS_REASONABLY_NECESSARY_BASE", text: "reasonably necessary", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "A scope qualifier permitting an action only to the extent it is considered reasonably needed.",
    plainDefinition: "They can do what they say is needed, as long as they call it reasonable.",
    whyItMatters: "The phrase limits authority in theory but leaves the real boundary open to argument. Check who decides what is necessary and whether any objective limit, such as minimum scope or duration, is stated.",
    inspectNearby: ["minimum necessary", "scope", "duration", "material security risk", "suspension"],
    matchPriority: 592,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_REVIEWING_AND_VALIDATING_ANY_OUTPUT",
    canonicalTerm: "reviewing and validating any output",
    aliases: [
      { aliasId: "CS_ALIAS_REVIEWING_AND_VALIDATING_ANY_OUTPUT_BASE", text: "reviewing and validating any output", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "A customer responsibility to examine generated output and confirm its accuracy or suitability before relying on it.",
    plainDefinition: "You are responsible for checking the result before you use it.",
    whyItMatters: "This language shifts accuracy and reliance risk toward the customer. If the output turns out wrong, the provider can point back to your duty to review it, so read what warranty, if any, survives.",
    inspectNearby: ["AI features", "may contain inaccuracies", "human review", "legal effects", "disclaimer"],
    matchPriority: 593,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_REASONABLE_ASSISTANCE",
    canonicalTerm: "reasonable assistance",
    aliases: [
      { aliasId: "CS_ALIAS_REASONABLE_ASSISTANCE_BASE", text: "reasonable assistance", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "A duty to provide sensible cooperation or support in connection with a claim, audit, investigation, or contractual task.",
    plainDefinition: "Help them in a reasonable way, without the contract saying exactly how much work that means.",
    whyItMatters: "The phrase can demand time, documents, personnel, and expense without a clear ceiling. Inspect who pays for the effort and what cooperation can actually be required of you.",
    inspectNearby: ["cooperation", "at its own expense", "audit", "indemnification", "document production"],
    matchPriority: 594,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_REASONABLE_OPINION",
    canonicalTerm: "reasonable opinion",
    aliases: [
      { aliasId: "CS_ALIAS_REASONABLE_OPINION_BASE", text: "reasonable opinion", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "A discretionary judgment that must be supported by a reasonable basis.",
    plainDefinition: "They get to decide, as long as they can call the decision reasonable.",
    whyItMatters: "The phrase hands one party real discretion over triggers like infringement risk, suspension, or replacement. The fight usually becomes whether the opinion was genuinely reasonable, so note what it controls.",
    inspectNearby: ["likely to become", "material risk", "suspension", "termination", "replacement"],
    matchPriority: 595,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_PERFORMANCE_OF_ITS_OBLIGATIONS",
    canonicalTerm: "performance of its obligations",
    aliases: [
      { aliasId: "CS_ALIAS_PERFORMANCE_OF_ITS_OBLIGATIONS_BASE", text: "performance of its obligations", matchMode: "EXACT_PHRASE" },
    ],
    category: "DUTIES_AND_PERMISSIONS",
    technicalDefinition: "The carrying out of the duties assigned to a party under the agreement.",
    plainDefinition: "Doing the work the contract says the party must do.",
    whyItMatters: "This phrase often anchors force-majeure, delay, breach, or dependency clauses. Check which obligations are excused, delayed, or preserved, since payment duties are commonly carved out and kept alive.",
    inspectNearby: ["force majeure", "delay", "failure to perform", "payment obligations", "cure period"],
    matchPriority: 596,
    enabled: true,
    version: "1.0.0",
  },
];
