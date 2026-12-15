// Crane & Shoree - phrase batch 4: insurance-linked liability limits and
// related core insurance terms.
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. Three bare insurance terms from the approved list (premium, policy)
// and one cap term (limit, in phraseBatch4CoreTerms) were too noisy as
// ordinary-English single words and were replaced with reserve candidates:
// "applicable order" (for premium) and "applicable statement of work" (for
// policy) appear here; "entire relationship" (for limit) appears in CoreTerms.

import type { ContractTermEntry } from "../types";

export const phraseBatch4Insurance: readonly ContractTermEntry[] = [
  // ── Insurance-linked limit phrases (16-25) ────────────────────────────────
  {
    termId: "CS_TERM_AVAILABLE_INSURANCE_PROCEEDS",
    canonicalTerm: "available insurance proceeds",
    aliases: [
      { aliasId: "CS_ALIAS_AVAILABLE_INSURANCE_PROCEEDS_BASE", text: "available insurance proceeds", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "A cap or recovery tied to the insurance money actually available for a claim.",
    plainDefinition: "You recover what the insurance pays out, not necessarily what you lost.",
    whyItMatters: "Available is the trap word. If the policy excludes the claim, the limit is shared, or the insurer denies coverage, available can mean very little. A recovery pegged to insurance is only as strong as the coverage behind it.",
    inspectNearby: ["available insurance", "policy limit", "per-occurrence limit", "policy exclusions"],
    matchPriority: 313,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_PER_OCCURRENCE_LIMIT",
    canonicalTerm: "per-occurrence limit",
    aliases: [
      { aliasId: "CS_ALIAS_PER_OCCURRENCE_LIMIT_HYPHEN", text: "per-occurrence limit", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_PER_OCCURRENCE_LIMIT_SPACED", text: "per occurrence limit", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "The most an insurance policy pays for any single incident.",
    plainDefinition: "The most the insurance covers for one event, no matter the total damage.",
    whyItMatters: "A healthy total policy can still have a modest per-occurrence limit. If your loss comes from one big incident, that single-event ceiling is the number that matters, not the headline aggregate. Check both.",
    inspectNearby: ["aggregate limit", "policy limit", "available insurance", "excess coverage"],
    matchPriority: 314,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_AGGREGATE_LIMIT",
    canonicalTerm: "aggregate limit",
    aliases: [
      { aliasId: "CS_ALIAS_AGGREGATE_LIMIT_BASE", text: "aggregate limit", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "The total an insurance policy will pay across all claims in a period.",
    plainDefinition: "The lifetime ceiling on the policy, shared across everything that goes wrong.",
    whyItMatters: "The aggregate is one shared pot. Earlier claims can drain it before yours arrives, leaving less than the number suggests. If several incidents are possible, the aggregate can quietly run dry when you need it.",
    inspectNearby: ["per-occurrence limit", "policy limit", "available insurance proceeds", "excess coverage"],
    matchPriority: 315,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_EXCESS_COVERAGE",
    canonicalTerm: "excess coverage",
    aliases: [
      { aliasId: "CS_ALIAS_EXCESS_COVERAGE_BASE", text: "excess coverage", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_EXCESS_INSURANCE_VAR", text: "excess insurance", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "Insurance that pays only after an underlying policy is exhausted.",
    plainDefinition: "Backup coverage that kicks in after the first policy runs out.",
    whyItMatters: "Excess coverage looks reassuring but only helps once the primary limit is used up, and only if it responds to the same claim. Gaps between the layers, or different exclusions, can leave a hole exactly where you needed cover.",
    inspectNearby: ["umbrella coverage", "aggregate limit", "policy limit", "policy exclusions"],
    matchPriority: 316,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_UMBRELLA_COVERAGE",
    canonicalTerm: "umbrella coverage",
    aliases: [
      { aliasId: "CS_ALIAS_UMBRELLA_COVERAGE_BASE", text: "umbrella coverage", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_UMBRELLA_POLICY_VAR", text: "umbrella policy", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "Broad extra coverage sitting above several underlying policies.",
    plainDefinition: "A layer stretched over several policies to add height to the coverage.",
    whyItMatters: "An umbrella can raise the total available, but it usually follows the terms and exclusions of what sits beneath it. If the underlying policy would not cover your claim, the umbrella often will not either. Read what it actually sits on top of.",
    inspectNearby: ["excess coverage", "aggregate limit", "available insurance", "policy exclusions"],
    matchPriority: 317,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_INSURANCE_LINKED_SUPER_CAP",
    canonicalTerm: "insurance-linked super cap",
    aliases: [
      { aliasId: "CS_ALIAS_INSURANCE_LINKED_SUPER_CAP_HYPHEN", text: "insurance-linked super cap", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_INSURANCE_LINKED_SUPERCAP_VAR", text: "insurance-linked supercap", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "A higher liability cap measured by reference to available insurance coverage or proceeds.",
    plainDefinition: "The contract ties recovery to the insurance money that may be available.",
    whyItMatters: "That sounds reassuring until the policy excludes the claim, the limit is shared across several incidents, or the insurer denies coverage. A cap tied to insurance is only as useful as the insurance definition behind it.",
    inspectNearby: ["available insurance", "per-occurrence limit", "aggregate limit", "excess coverage", "policy exclusions"],
    matchPriority: 318,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_AVAILABLE_INSURANCE",
    canonicalTerm: "available insurance",
    aliases: [
      { aliasId: "CS_ALIAS_AVAILABLE_INSURANCE_BASE", text: "available insurance", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "The insurance actually on hand and responsive to a claim, as opposed to insurance a party might carry in general.",
    plainDefinition: "Not the insurance they have, but the insurance that will actually pay this claim.",
    whyItMatters: "The gap between insurance carried and insurance available is where recovery disappears. Exclusions, shared limits, and prior claims all shrink what is available. If a cap turns on this phrase, its definition is doing quiet heavy lifting.",
    inspectNearby: ["available insurance proceeds", "policy limit", "policy exclusions", "aggregate limit"],
    matchPriority: 319,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_INSURANCE_PROCEEDS",
    canonicalTerm: "insurance proceeds",
    aliases: [
      { aliasId: "CS_ALIAS_INSURANCE_PROCEEDS_BASE", text: "insurance proceeds", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "The money an insurer actually pays out on a claim.",
    plainDefinition: "The dollars the insurer actually hands over, after everyone argues about coverage.",
    whyItMatters: "Proceeds are what is left after deductibles, exclusions, and coverage fights, not the policy's headline number. Tying your recovery to proceeds means you inherit every reason an insurer might pay less. Check what stands between the policy and the payout.",
    inspectNearby: ["available insurance proceeds", "policy limit", "deductible", "policy exclusions"],
    matchPriority: 320,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_APPLICABLE_INSURANCE_LIMITS",
    canonicalTerm: "applicable insurance limits",
    aliases: [
      { aliasId: "CS_ALIAS_APPLICABLE_INSURANCE_LIMITS_BASE", text: "applicable insurance limits", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_APPLICABLE_INSURANCE_LIMIT_SINGULAR", text: "applicable insurance limit", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "The specific policy limits that apply to a given claim under an insurance-linked cap.",
    plainDefinition: "The precise policy ceilings that decide how much insurance backs your claim.",
    whyItMatters: "Applicable narrows the limits to whichever ones fit the claim, which can be smaller than the total insurance carried. When a cap points here, the definition of which limits apply is where the real ceiling hides. Read it before you trust the coverage.",
    inspectNearby: ["policy limit", "per-occurrence limit", "aggregate limit", "available insurance"],
    matchPriority: 321,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_POLICY_LIMIT",
    canonicalTerm: "policy limit",
    aliases: [
      { aliasId: "CS_ALIAS_POLICY_LIMIT_BASE", text: "policy limit", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_POLICY_LIMITS_PLURAL", text: "policy limits", matchMode: "EXACT_PHRASE" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "The maximum an insurance policy will pay, per occurrence or in aggregate.",
    plainDefinition: "The ceiling written into the insurance policy itself.",
    whyItMatters: "When a liability cap is tied to policy limits, the insurance contract sets your recovery, and you may never see that contract. A modest limit, a shared aggregate, or a big deductible can all sit inside it. Ask to see the actual limits.",
    inspectNearby: ["per-occurrence limit", "aggregate limit", "available insurance proceeds", "deductible"],
    matchPriority: 322,
    enabled: true,
    version: "1.0.0",
  },

  // ── Core insurance terms (71, 72, 74-78, 80) plus reserves for 73/79 ───────
  {
    termId: "CS_TERM_INSURER",
    canonicalTerm: "insurer",
    aliases: [
      { aliasId: "CS_ALIAS_INSURER_BASE", text: "insurer", matchMode: "BOUNDARY_TERM" },
      { aliasId: "CS_ALIAS_INSURERS_PLURAL", text: "insurers", matchMode: "BOUNDARY_TERM" },
    ],
    category: "LIABILITY_CAPS_AND_RISK_ALLOCATION",
    technicalDefinition: "The company that provides insurance coverage and decides whether a claim is paid.",
    plainDefinition: "The company that actually decides whether the insurance pays.",
    whyItMatters: "When a cap is tied to insurance, the insurer, a third party with its own interests, effectively sits between you and your recovery. It can deny, delay, or dispute coverage. A promise backed by an insurer is a promise with a gatekeeper.",
    inspectNearby: ["available insurance", "policy exclusions", "insurance proceeds", "coverage"],
    matchPriority: 326,
    enabled: true,
    version: "1.0.0",
  },
];
