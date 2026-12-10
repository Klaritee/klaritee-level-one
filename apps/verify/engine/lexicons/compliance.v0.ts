// engine/lexicons/compliance.v0.ts
// Compliance lens lexicons for regulatory language detection
// Based on FTC enforcement patterns: SkyMed, Drizly, NTT Global Data Centers

// B1: False compliance seals - absolute compliance claims
export const COMPLIANCE_ABSOLUTE_CLAIMS = [
  "fully compliant",
  "100% compliant",
  "completely compliant",
  "total compliance",
  "full compliance",
  "fully hipaa compliant",
  "fully gdpr compliant",
  "fully pci compliant",
  "hipaa compliant",
  "gdpr compliant",
  "pci compliant",
  "ccpa compliant",
  "sox compliant",
  "fedramp compliant",
  "compliant with all",
  "meets all requirements",
  "exceeds all requirements",
] as const;

// B2/B4: Certification terminology misuse
export const COMPLIANCE_CERTIFICATION_TERMS = [
  "soc 2 certified",
  "soc2 certified",
  "iso certified",
  "iso 27001 certified",
  "hipaa certified",
  "gdpr certified",
  "pci certified",
  "fedramp certified",
  "certified compliant",
  "certification",
  "we are certified",
  "has been certified",
  "achieved certification",
] as const;

// B3: Guarantee and assurance words
export const COMPLIANCE_GUARANTEE_WORDS = [
  "guarantee",
  "guarantees",
  "guaranteed",
  "ensure",
  "ensures",
  "ensured",
  "zero risk",
  "no risk",
  "eliminates risk",
  "eliminate all risk",
  "risk-free",
  "cannot be breached",
  "cannot be hacked",
  "unhackable",
  "impenetrable",
  "bulletproof",
  "foolproof",
  "fail-safe",
  "failsafe",
] as const;

// Scope ambiguity - vague compliance language
export const COMPLIANCE_SCOPE_AMBIGUITY = [
  "industry-standard",
  "industry standard",
  "best practices",
  "best-in-class",
  "world-class",
  "enterprise-grade",
  "bank-level",
  "military-grade",
  "commercially reasonable",
  "appropriate measures",
  "reasonable measures",
  "adequate protection",
  "robust security",
  "comprehensive security",
  "state-of-the-art",
] as const;

// Regulatory framework names (for context detection)
export const COMPLIANCE_REGULATORY_NAMES = [
  "hipaa",
  "gdpr",
  "ccpa",
  "pci dss",
  "pci-dss",
  "sox",
  "sarbanes-oxley",
  "fedramp",
  "fisma",
  "nist",
  "iso 27001",
  "iso27001",
  "soc 2",
  "soc2",
  "soc 1",
  "soc1",
  "hitrust",
  "dfars",
  "itar",
  "cmmc",
  "glba",
  "ferpa",
  "coppa",
] as const;

// B5: Data residency absolute claims
export const COMPLIANCE_DATA_RESIDENCY = [
  "no data leaves",
  "no customer data leaves",
  "data never leaves",
  "no data ever leaves",
  "data remains in",
  "data stays in",
  "data will never leave",
  "never leaves the",
  "stored only in",
  "processed only in",
  "all data stays",
  "100% us-based",
  "100% domestic",
  "never transferred",
  "never shared outside",
] as const;

// B6: Defunct framework references
export const COMPLIANCE_DEFUNCT_FRAMEWORKS = [
  "privacy shield",
  "eu-us privacy shield",
  "us-eu privacy shield",
  "safe harbor",
  "safe harbour",
  "privacy shield certified",
  "privacy shield framework",
  "participates in privacy shield",
  "participant in privacy shield",
] as const;

// Proof artifacts that reduce severity (evidence of actual compliance work)
export const COMPLIANCE_PROOF_ARTIFACTS = [
  "attestation report",
  "audit report",
  "soc 2 type ii",
  "soc 2 type 2",
  "type ii report",
  "type 2 report",
  "penetration test",
  "pen test results",
  "third-party audit",
  "independent audit",
  "external audit",
  "certification letter",
  "compliance certificate",
  "dated assessment",
  "annual audit",
  "audited by",
  "verified by",
  "assessed by",
  "as of",
  "valid through",
  "expires",
  "last audited",
  "most recent audit",
] as const;