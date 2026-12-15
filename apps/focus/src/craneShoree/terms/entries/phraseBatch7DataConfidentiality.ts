// Crane & Shoree - phrase batch 7: data-privacy/security and confidentiality
// qualifier phrases (operational contract landmines).
//
// DATA, not code. Neutral vocabulary recognized by the shared matcher. No em
// dashes. "benchmarking" and "attestation" are legitimate standalone words and
// use BOUNDARY_TERM; "industry-standard" carries its true spacing variant.

import type { ContractTermEntry } from "../types";

export const phraseBatch7DataConfidentiality: readonly ContractTermEntry[] = [
  // ── Data privacy and security (priorities 601-607) ────────────────────────
  {
    termId: "CS_TERM_MATERIAL_SECURITY_RISK",
    canonicalTerm: "material security risk",
    aliases: [
      { aliasId: "CS_ALIAS_MATERIAL_SECURITY_RISK_BASE", text: "material security risk", matchMode: "EXACT_PHRASE" },
    ],
    category: "DATA_PRIVACY_AND_SECURITY",
    technicalDefinition: "A security threat treated as significant enough to justify protective action such as suspension or restriction.",
    plainDefinition: "A security problem serious enough for them to act.",
    whyItMatters: "This phrase can let a provider suspend or restrict service quickly. If material is left undefined, the provider effectively controls the threshold, so check the scope and whether access is restored afterward.",
    inspectNearby: ["suspension", "emergency action", "notice", "minimum scope", "restore access"],
    matchPriority: 601,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_PERMANENTLY_UNRECOVERABLE",
    canonicalTerm: "permanently unrecoverable",
    aliases: [
      { aliasId: "CS_ALIAS_PERMANENTLY_UNRECOVERABLE_BASE", text: "permanently unrecoverable", matchMode: "EXACT_PHRASE" },
    ],
    category: "DATA_PRIVACY_AND_SECURITY",
    technicalDefinition: "A data state in which information cannot reasonably be restored or retrieved.",
    plainDefinition: "Deleted so it cannot be brought back.",
    whyItMatters: "This is stronger than ordinary deletion, but the contract may still carve out backups, legal retention, logs, or disaster-recovery copies. Read what is actually promised gone versus what quietly survives.",
    inspectNearby: ["data deletion", "backup archives", "retention", "export period", "legal hold"],
    matchPriority: 602,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_BENCHMARKING",
    canonicalTerm: "benchmarking",
    aliases: [
      { aliasId: "CS_ALIAS_BENCHMARKING_BASE", text: "benchmarking", matchMode: "BOUNDARY_TERM" },
    ],
    category: "DATA_PRIVACY_AND_SECURITY",
    technicalDefinition: "Comparing performance, usage, results, or characteristics against other data or standards.",
    plainDefinition: "Using the data to compare how things perform.",
    whyItMatters: "Benchmarking may be a permitted use of service data or de-identified data, sometimes reaching your usage. Check whether customer-specific information can be inferred or disclosed in the process.",
    inspectNearby: ["aggregated data", "de-identified data", "service data", "analytics", "confidentiality"],
    matchPriority: 603,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_INDUSTRY_STANDARD",
    canonicalTerm: "industry-standard",
    aliases: [
      { aliasId: "CS_ALIAS_INDUSTRY_STANDARD_HYPHEN", text: "industry-standard", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_INDUSTRY_STANDARD_SPACED", text: "industry standard", matchMode: "EXACT_PHRASE" },
    ],
    category: "DATA_PRIVACY_AND_SECURITY",
    technicalDefinition: "A qualifier pointing to practices commonly used in the relevant industry without naming a specific published standard.",
    plainDefinition: "What the industry supposedly normally does.",
    whyItMatters: "It sounds concrete but can point to an unwritten average that shifts over time. If a particular control matters to you, look for a named standard or a measurable requirement instead.",
    inspectNearby: ["encryption", "security safeguards", "generally accepted industry standards", "audit", "technical measures"],
    matchPriority: 604,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_ENCRYPTION_ALGORITHMS",
    canonicalTerm: "encryption algorithms",
    aliases: [
      { aliasId: "CS_ALIAS_ENCRYPTION_ALGORITHMS_BASE", text: "encryption algorithms", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_ENCRYPTION_ALGORITHM_SINGULAR", text: "encryption algorithm", matchMode: "EXACT_PHRASE" },
    ],
    category: "DATA_PRIVACY_AND_SECURITY",
    technicalDefinition: "The mathematical methods used to encrypt data.",
    plainDefinition: "The technical method used to scramble data.",
    whyItMatters: "Naming encryption algorithms sounds reassuring, but the phrase alone says nothing about strength, version, key management, or whether outdated methods still qualify. Look for specifics before relying on it.",
    inspectNearby: ["encrypted in transit", "encrypted at rest", "key management", "industry-standard", "security controls"],
    matchPriority: 605,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_ATTESTATION",
    canonicalTerm: "attestation",
    aliases: [
      { aliasId: "CS_ALIAS_ATTESTATION_BASE", text: "attestation", matchMode: "BOUNDARY_TERM" },
      { aliasId: "CS_ALIAS_ATTESTATIONS_PLURAL", text: "attestations", matchMode: "BOUNDARY_TERM" },
    ],
    category: "DATA_PRIVACY_AND_SECURITY",
    technicalDefinition: "A formal statement or report confirming that specified controls or conditions were assessed.",
    plainDefinition: "A formal assurance that someone checked and signed off.",
    whyItMatters: "An attestation is useful evidence but is not the same as a guarantee. Check what it actually covers, who issued it, and how current it is before treating it as proof of security.",
    inspectNearby: ["SOC report", "audit report", "certification", "security review", "assessment period"],
    matchPriority: 606,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_IDENTIFIABLE_NATURAL_PERSON",
    canonicalTerm: "identifiable natural person",
    aliases: [
      { aliasId: "CS_ALIAS_IDENTIFIABLE_NATURAL_PERSON_BASE", text: "identifiable natural person", matchMode: "EXACT_PHRASE" },
    ],
    category: "DATA_PRIVACY_AND_SECURITY",
    technicalDefinition: "A living individual who can be identified directly or indirectly from information.",
    plainDefinition: "A real person who can be figured out from the data.",
    whyItMatters: "This phrase sits at the center of most privacy definitions. If a person can be identified, the data may fall within personal-data obligations, so watch how broadly identifiable is drawn.",
    inspectNearby: ["personal data", "identified person", "de-identified", "data subject", "privacy law"],
    matchPriority: 607,
    enabled: true,
    version: "1.0.0",
  },

  // ── Confidentiality (priorities 611-612) ──────────────────────────────────
  {
    termId: "CS_TERM_CONFIDENTIALITY_OBLIGATIONS",
    canonicalTerm: "confidentiality obligations",
    aliases: [
      { aliasId: "CS_ALIAS_CONFIDENTIALITY_OBLIGATIONS_BASE", text: "confidentiality obligations", matchMode: "EXACT_PHRASE" },
      { aliasId: "CS_ALIAS_CONFIDENTIALITY_OBLIGATION_SINGULAR", text: "confidentiality obligation", matchMode: "EXACT_PHRASE" },
    ],
    category: "CONFIDENTIALITY",
    technicalDefinition: "The duties imposed on a party to protect confidential information from unauthorized use or disclosure.",
    plainDefinition: "The rules requiring someone to keep information secret.",
    whyItMatters: "These obligations often continue after termination and can bind employees, affiliates, advisers, and contractors. Read how long they last and exactly who is covered.",
    inspectNearby: ["confidential information", "survival", "need to know", "disclosure", "trade secrets"],
    matchPriority: 611,
    enabled: true,
    version: "1.0.0",
  },
  {
    termId: "CS_TERM_WRITTEN_OBLIGATIONS_OF_CONFIDENTIALITY",
    canonicalTerm: "written obligations of confidentiality",
    aliases: [
      { aliasId: "CS_ALIAS_WRITTEN_OBLIGATIONS_OF_CONFIDENTIALITY_BASE", text: "written obligations of confidentiality", matchMode: "EXACT_PHRASE" },
    ],
    category: "CONFIDENTIALITY",
    technicalDefinition: "Written confidentiality duties imposed on people permitted to receive protected information.",
    plainDefinition: "Anyone who sees the information must already be bound in writing to keep it secret.",
    whyItMatters: "This phrase controls who may receive confidential information and how formally they must be bound before they do. Check whether their obligations must be no less protective than the ones in this contract.",
    inspectNearby: ["employees", "affiliates", "professional advisers", "need to know", "no less protective"],
    matchPriority: 612,
    enabled: true,
    version: "1.0.0",
  },
];
