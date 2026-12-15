// Crane & Shoree — neutral legal-term subject categories.
//
// These are product-facing SUBJECT labels for legal language. They are NOT
// substantive risk-detector categories, and they carry no severity. A category
// only says which area of a contract a term belongs to; it never implies a
// clause is defective, one-sided, or risky.
//
// Category metadata is for display and future filtering only. It MUST NOT
// control default result ordering — default ordering is document reading order
// (see matching/matchTerms.ts and engine/runCraneShoreeTermAnalysis.ts).

export type ContractTermCategory =
  | "CONTRACT_BASICS"
  | "DUTIES_AND_PERMISSIONS"
  | "PERFORMANCE_STANDARDS"
  | "PAYMENT_AND_FEES"
  | "PAYMENT_CONSEQUENCES"
  | "TERM_AND_RENEWAL"
  | "TERMINATION"
  | "LIABILITY_AND_DAMAGES"
  | "LIABILITY_CAPS_AND_RISK_ALLOCATION"
  | "INDEMNIFICATION"
  | "WARRANTIES_AND_DISCLAIMERS"
  | "CONFIDENTIALITY"
  | "INTELLECTUAL_PROPERTY"
  | "DATA_PRIVACY_AND_SECURITY"
  | "EMPLOYMENT_AND_RESTRICTIVE_COVENANTS"
  | "ASSIGNMENT_AND_CONTROL"
  | "DISPUTES_AND_REMEDIES"
  | "NOTICES_AND_TIMING"
  | "BOILERPLATE_AND_INTERPRETATION"
  | "MERGERS_AND_TRANSACTIONS"
  | "OWNERSHIP_AND_EQUITY";

export type ContractTermCategoryMetadata = {
  id: ContractTermCategory;
  label: string;
  description: string;
};

// Frozen, deterministically ordered metadata. Order here is a stable authoring
// order for display/serialization only; it does not order matched occurrences.
export const CONTRACT_TERM_CATEGORY_METADATA: readonly ContractTermCategoryMetadata[] =
  Object.freeze([
    { id: "CONTRACT_BASICS", label: "Contract basics", description: "Foundational terms that establish the contract itself." },
    { id: "DUTIES_AND_PERMISSIONS", label: "Duties and permissions", description: "Language about what a party must do or may do." },
    { id: "PERFORMANCE_STANDARDS", label: "Performance standards", description: "Terms describing how well or how a duty must be performed." },
    { id: "PAYMENT_AND_FEES", label: "Payment and fees", description: "Terms about money owed, prices, and fees." },
    { id: "PAYMENT_CONSEQUENCES", label: "Payment consequences", description: "Terms about what happens around payment events." },
    { id: "TERM_AND_RENEWAL", label: "Term and renewal", description: "Terms about how long the contract lasts and how it renews." },
    { id: "TERMINATION", label: "Termination", description: "Terms about ending the contract." },
    { id: "LIABILITY_AND_DAMAGES", label: "Liability and damages", description: "Terms about legal responsibility and damages." },
    { id: "LIABILITY_CAPS_AND_RISK_ALLOCATION", label: "Liability caps and risk allocation", description: "Terms about limiting and allocating risk." },
    { id: "INDEMNIFICATION", label: "Indemnification", description: "Terms about one party covering another's losses." },
    { id: "WARRANTIES_AND_DISCLAIMERS", label: "Warranties and disclaimers", description: "Terms about promises made and promises disclaimed." },
    { id: "CONFIDENTIALITY", label: "Confidentiality", description: "Terms about protecting non-public information." },
    { id: "INTELLECTUAL_PROPERTY", label: "Intellectual property", description: "Terms about ownership and use of IP." },
    { id: "DATA_PRIVACY_AND_SECURITY", label: "Data privacy and security", description: "Terms about handling data and security." },
    { id: "EMPLOYMENT_AND_RESTRICTIVE_COVENANTS", label: "Employment and restrictive covenants", description: "Terms about employment duties and restrictions." },
    { id: "ASSIGNMENT_AND_CONTROL", label: "Assignment and control", description: "Terms about transferring rights or control." },
    { id: "DISPUTES_AND_REMEDIES", label: "Disputes and remedies", description: "Terms about resolving disputes and available remedies." },
    { id: "NOTICES_AND_TIMING", label: "Notices and timing", description: "Terms about required notices and time limits." },
    { id: "BOILERPLATE_AND_INTERPRETATION", label: "Boilerplate and interpretation", description: "Standard clauses and rules for reading the contract." },
    { id: "MERGERS_AND_TRANSACTIONS", label: "Mergers and transactions", description: "Terms specific to M&A and transactions." },
    { id: "OWNERSHIP_AND_EQUITY", label: "Ownership and equity", description: "Terms about ownership interests and equity." },
  ]);

// Runtime-checkable set of valid category ids, derived from the metadata so the
// two can never drift. Used by registry validation to reject invalid categories.
export const CONTRACT_TERM_CATEGORY_IDS: ReadonlySet<ContractTermCategory> =
  new Set(CONTRACT_TERM_CATEGORY_METADATA.map((entry) => entry.id));

const CONTRACT_TERM_CATEGORY_LABELS: ReadonlyMap<ContractTermCategory, string> = new Map(
  CONTRACT_TERM_CATEGORY_METADATA.map((entry) => [entry.id, entry.label]),
);

/** The display label for a category, from the metadata above. */
export function contractCategoryLabel(id: ContractTermCategory): string {
  return CONTRACT_TERM_CATEGORY_LABELS.get(id) ?? id;
}

export const isContractTermCategory = (value: unknown): value is ContractTermCategory =>
  typeof value === "string" &&
  CONTRACT_TERM_CATEGORY_IDS.has(value as ContractTermCategory);
