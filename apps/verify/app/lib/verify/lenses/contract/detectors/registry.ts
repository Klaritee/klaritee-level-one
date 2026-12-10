// app/lib/verify/lenses/contract/detectors/registry.ts
// Contract Lens — Detector Registry
// 37 detectors: 25 core + 12 super (litigation drivers)
// Metadata only — no detection logic in this file.

import type { ContractCategory } from "../types";

export type ContractDetectorSeverity = "low" | "med" | "high" | "critical";

export type ContractDetectorEntry = {
  reasonCode: string;
  title: string;
  category: ContractCategory;
  severity: ContractDetectorSeverity;
  isSuper: boolean;
  description: string;
};

// ─── CORE DETECTORS (25) ───────────────────────────────────────

const coreDetectors: ContractDetectorEntry[] = [
  {
    reasonCode: "CONTRACT_INTERNAL_CONTRADICTION",
    title: "Internal Contradiction",
    category: "structural",
    severity: "critical",
    isSuper: false,
    description:
      "Two or more clauses within the same agreement impose mutually exclusive requirements, creating an unresolvable conflict that could void enforceability of the affected provisions.",
  },
  {
    reasonCode: "CONTRACT_SCOPE_DRIFT",
    title: "Scope Drift",
    category: "structural",
    severity: "high",
    isSuper: false,
    description:
      "The scope of services, deliverables, or obligations described in later sections materially exceeds or contradicts the scope defined in the recitals or primary scope clause.",
  },
  {
    reasonCode: "CONTRACT_DEFINITION_INCONSISTENCY",
    title: "Definition Inconsistency",
    category: "structural",
    severity: "med",
    isSuper: false,
    description:
      "A defined term is used in the body of the agreement in a way that conflicts with or materially departs from its definition in the definitions section.",
  },
  {
    reasonCode: "CONTRACT_REFERENCE_BREAK",
    title: "Broken Cross-Reference",
    category: "structural",
    severity: "med",
    isSuper: false,
    description:
      "A cross-reference to another section, schedule, or exhibit points to a provision that does not exist, has been renumbered, or was removed without updating the reference.",
  },
  {
    reasonCode: "CONTRACT_AMBIGUOUS_TERM_USAGE",
    title: "Ambiguous Term Usage",
    category: "structural",
    severity: "med",
    isSuper: false,
    description:
      "A key term is used without definition, or the same concept is referred to by multiple different terms, creating ambiguity about what is actually being specified.",
  },
  {
    reasonCode: "CONTRACT_OBLIGATION_ASYMMETRY",
    title: "Obligation Asymmetry",
    category: "obligation",
    severity: "high",
    isSuper: false,
    description:
      "One party bears materially disproportionate obligations compared to the other without corresponding consideration, creating an imbalanced duty structure that may indicate unfair terms.",
  },
  {
    reasonCode: "CONTRACT_UNILATERAL_TERMINATION_POWER",
    title: "Unilateral Termination Power",
    category: "obligation",
    severity: "high",
    isSuper: false,
    description:
      "One party has the right to terminate the agreement at will or on broad discretionary grounds while the other party has no equivalent right, creating a one-sided exit mechanism.",
  },
  {
    reasonCode: "CONTRACT_MUTUALITY_FAILURE",
    title: "Mutuality Failure",
    category: "obligation",
    severity: "high",
    isSuper: false,
    description:
      "A covenant, warranty, or representation is required of one party but not the other in circumstances where mutuality would be expected, suggesting a drafting gap or intentional asymmetry.",
  },
  {
    reasonCode: "CONTRACT_PERFORMANCE_WITHOUT_COUNTERPART",
    title: "Performance Without Counterpart",
    category: "obligation",
    severity: "med",
    isSuper: false,
    description:
      "A party is required to perform an obligation without a clearly stated reciprocal obligation or consideration from the other party, potentially undermining enforceability.",
  },
  {
    reasonCode: "CONTRACT_OBLIGATION_TRIGGER_MISSING",
    title: "Obligation Trigger Missing",
    category: "obligation",
    severity: "med",
    isSuper: false,
    description:
      "An obligation exists without a clear triggering event, condition precedent, or activation mechanism, leaving it unclear when or whether the obligation actually arises.",
  },
  {
    reasonCode: "CONTRACT_INDEMNITY_ASYMMETRY",
    title: "Indemnity Asymmetry",
    category: "liability",
    severity: "high",
    isSuper: false,
    description:
      "The indemnification obligations are materially one-sided, with one party bearing broad indemnity duties while the other has narrow or no reciprocal obligations.",
  },
  {
    reasonCode: "CONTRACT_UNLIMITED_LIABILITY",
    title: "Unlimited Liability",
    category: "liability",
    severity: "critical",
    isSuper: false,
    description:
      "One or both parties face unlimited liability exposure with no cap, carve-out framework, or insurance backstop, creating potentially existential financial risk.",
  },
  {
    reasonCode: "CONTRACT_LIABILITY_CAP_IMBALANCE",
    title: "Liability Cap Imbalance",
    category: "liability",
    severity: "high",
    isSuper: false,
    description:
      "Liability caps apply asymmetrically, with one party's exposure capped at a fraction of the other's, or one party's cap contains broad carve-outs that effectively negate the cap.",
  },
  {
    reasonCode: "CONTRACT_INDEMNITY_SCOPE_EXPANSION",
    title: "Indemnity Scope Expansion",
    category: "liability",
    severity: "high",
    isSuper: false,
    description:
      "The indemnification clause extends beyond direct losses to include consequential, punitive, or speculative damages without adequate limitation, expanding exposure beyond typical commercial risk allocation.",
  },
  {
    reasonCode: "CONTRACT_REMEDY_WITHOUT_TRIGGER",
    title: "Remedy Without Trigger",
    category: "liability",
    severity: "med",
    isSuper: false,
    description:
      "A remedy is specified without a clearly defined triggering breach, default, or event, making it unclear when the remedy becomes available and potentially enabling arbitrary enforcement.",
  },
  {
    reasonCode: "CONTRACT_PAYMENT_TRIGGER_AMBIGUITY",
    title: "Payment Trigger Ambiguity",
    category: "economic",
    severity: "high",
    isSuper: false,
    description:
      "Payment obligations are tied to milestones, deliverables, or conditions that are vaguely defined, creating dispute risk around when payment is actually due.",
  },
  {
    reasonCode: "CONTRACT_DELIVERABLE_PAYMENT_MISMATCH",
    title: "Deliverable-Payment Mismatch",
    category: "economic",
    severity: "high",
    isSuper: false,
    description:
      "The payment schedule does not align with the deliverable or milestone schedule, creating periods where one party has disproportionate financial exposure.",
  },
  {
    reasonCode: "CONTRACT_COMPENSATION_SCOPE_DRIFT",
    title: "Compensation Scope Drift",
    category: "economic",
    severity: "med",
    isSuper: false,
    description:
      "The compensation structure described in the commercial terms does not fully cover all services or deliverables described in the scope of work, leaving work that may be expected but not compensated.",
  },
  {
    reasonCode: "CONTRACT_PRICE_ESCALATION_UNDEFINED",
    title: "Price Escalation Undefined",
    category: "economic",
    severity: "med",
    isSuper: false,
    description:
      "The agreement spans multiple years but contains no price adjustment mechanism, index reference, or escalation clause, exposing one party to inflation or cost-increase risk.",
  },
  {
    reasonCode: "CONTRACT_FINANCIAL_PENALTY_IMBALANCE",
    title: "Financial Penalty Imbalance",
    category: "economic",
    severity: "high",
    isSuper: false,
    description:
      "Penalty provisions apply asymmetrically, with one party facing liquidated damages, late fees, or holdbacks that have no equivalent consequence for the other party's failures.",
  },
  {
    reasonCode: "CONTRACT_TIMELINE_CONFLICT",
    title: "Timeline Conflict",
    category: "temporal",
    severity: "high",
    isSuper: false,
    description:
      "Two or more timeline provisions create impossible or conflicting deadlines, such as a delivery due date that precedes the agreed start date or overlapping exclusive periods.",
  },
  {
    reasonCode: "CONTRACT_NOTICE_WINDOW_CONFLICT",
    title: "Notice Window Conflict",
    category: "temporal",
    severity: "med",
    isSuper: false,
    description:
      "Notice periods for termination, renewal, or amendment conflict with each other or are shorter than the time reasonably needed to take the required action.",
  },
  {
    reasonCode: "CONTRACT_AUTO_RENEWAL_AMBIGUITY",
    title: "Auto-Renewal Ambiguity",
    category: "temporal",
    severity: "med",
    isSuper: false,
    description:
      "The auto-renewal mechanism is unclear about renewal term length, price adjustments upon renewal, or the opt-out window, creating risk of unintended commitment extension.",
  },
  {
    reasonCode: "CONTRACT_DURATION_UNDEFINED",
    title: "Duration Undefined",
    category: "temporal",
    severity: "high",
    isSuper: false,
    description:
      "The agreement or a key obligation has no defined duration, end date, or termination mechanism, potentially creating a perpetual commitment with no clear exit path.",
  },
  {
    reasonCode: "CONTRACT_EVENT_SEQUENCE_FAILURE",
    title: "Event Sequence Failure",
    category: "temporal",
    severity: "med",
    isSuper: false,
    description:
      "Events that logically depend on each other are sequenced incorrectly, such as an acceptance period beginning before delivery or a cure period shorter than the notification period.",
  },
  {
    reasonCode: "CONTRACT_WARRANTY_DISCLAIMER_OVERREACH",
    title: "Warranty Disclaimer Overreach",
    category: "liability",
    severity: "high",
    isSuper: false,
    description:
      "Warranty disclaimer language is so broad that it may erase baseline product, service, or performance accountability that would ordinarily be expected in the relationship.",
  },
  {
    reasonCode: "CONTRACT_SILENT_ASSIGNMENT",
    title: "Silent Assignment",
    category: "structural",
    severity: "high",
    isSuper: false,
    description:
      "One party may assign, transfer, or materially restructure the agreement without the other party's consent or meaningful notice.",
  },
  {
    reasonCode: "CONTRACT_SURVIVAL_OVERREACH",
    title: "Survival Overreach",
    category: "temporal",
    severity: "high",
    isSuper: false,
    description:
      "Survival language extends restrictive obligations beyond a reasonable post-termination period or suggests perpetual effect disconnected from the agreement's purpose.",
  },
  {
    reasonCode: "CONTRACT_IP_ASSIGNMENT_OVERREACH",
    title: "IP Assignment Overreach",
    category: "liability",
    severity: "critical",
    isSuper: false,
    description:
      "IP assignment language sweeps too broadly, including inventions, improvements, or work outside the expected scope of the engagement or employment relationship.",
  },
  {
    reasonCode: "CONTRACT_RESTRICTIVE_COVENANT_OVERBREADTH",
    title: "Restrictive Covenant Overbreadth",
    category: "obligation",
    severity: "critical",
    isSuper: false,
    description:
      "A non-compete, non-solicit, or related restrictive covenant is overbroad in duration, geography, activity scope, or customer reach.",
  },
  {
    reasonCode: "CONTRACT_GENRE_PURPOSE_DEVIATION",
    title: "Genre Purpose Deviation",
    category: "structural",
    severity: "high",
    isSuper: false,
    description:
      "The agreement contains multiple clause categories that do not fit the contract type's core purpose, suggesting the document has drifted into a different risk profile.",
  },
];

// ─── SUPER DETECTORS (12) — Litigation Drivers ─────────────────

const superDetectors: ContractDetectorEntry[] = [
  {
    reasonCode: "CONTRACT_INDEMNITY_EXPLOSION",
    title: "Indemnity Explosion",
    category: "super",
    severity: "critical",
    isSuper: true,
    description:
      "The combination of broad indemnity scope, absence of liability cap, and inclusion of consequential damages creates a potential exposure that vastly exceeds the contract value and could be existential for the indemnifying party.",
  },
  {
    reasonCode: "CONTRACT_LIABILITY_CAP_EVASION",
    title: "Liability Cap Evasion",
    category: "super",
    severity: "critical",
    isSuper: true,
    description:
      "Carve-outs, exclusions, or separate indemnity obligations effectively render the stated liability cap meaningless, creating the appearance of limited exposure while preserving unlimited risk through side channels.",
  },
  {
    reasonCode: "CONTRACT_TERMINATION_TRAP",
    title: "Termination Trap",
    category: "super",
    severity: "critical",
    isSuper: true,
    description:
      "The termination provisions are structured so that one party cannot practically exit the agreement without triggering penalties, forfeiting accrued rights, or being liable for the full remaining contract value.",
  },
  {
    reasonCode: "CONTRACT_PERPETUAL_RENEWAL_TRAP",
    title: "Perpetual Renewal Trap",
    category: "super",
    severity: "high",
    isSuper: true,
    description:
      "Auto-renewal provisions combined with a narrow or ambiguous opt-out window and escalating terms create a mechanism that practically prevents exit and locks a party into progressively unfavorable commitments.",
  },
  {
    reasonCode: "CONTRACT_SCOPE_EXPANSION_LOOP",
    title: "Scope Expansion Loop",
    category: "super",
    severity: "high",
    isSuper: true,
    description:
      "Change order, amendment, or scope variation provisions allow one party to unilaterally or easily expand the scope of work without corresponding price adjustments, creating an unbounded obligation growth mechanism.",
  },
  {
    reasonCode: "CONTRACT_PAYMENT_FRONTLOAD_RISK",
    title: "Payment Frontload Risk",
    category: "super",
    severity: "high",
    isSuper: true,
    description:
      "The payment structure requires substantial upfront payment before meaningful deliverables or performance, combined with weak refund or clawback provisions, creating a significant advance-payment risk.",
  },
  {
    reasonCode: "CONTRACT_DATA_LIABILITY_VOID",
    title: "Data Liability Void",
    category: "super",
    severity: "critical",
    isSuper: true,
    description:
      "The agreement involves processing, storing, or transferring personal or sensitive data but lacks adequate data protection obligations, breach notification requirements, or clear liability allocation for data incidents.",
  },
  {
    reasonCode: "CONTRACT_CONFIDENTIALITY_ASYMMETRY",
    title: "Confidentiality Asymmetry",
    category: "super",
    severity: "high",
    isSuper: true,
    description:
      "Confidentiality obligations bind one party materially more broadly than the other, or survival periods and permitted disclosure exceptions are asymmetric, creating unequal information protection.",
  },
  {
    reasonCode: "CONTRACT_PERFORMANCE_METRIC_VOID",
    title: "Performance Metric Void",
    category: "super",
    severity: "high",
    isSuper: true,
    description:
      "Service levels, acceptance criteria, or performance standards are referenced but never defined with measurable thresholds, making it impossible to objectively determine whether performance obligations have been met.",
  },
  {
    reasonCode: "CONTRACT_FORCE_MAJEURE_OVERREACH",
    title: "Force Majeure Overreach",
    category: "super",
    severity: "high",
    isSuper: true,
    description:
      "The force majeure clause is drafted so broadly that it covers foreseeable commercial risks, economic downturns, or ordinary business disruptions, effectively converting a risk allocation tool into a general excuse for non-performance.",
  },
  {
    reasonCode: "CONTRACT_JURISDICTION_ADVANTAGE",
    title: "Jurisdiction Advantage",
    category: "super",
    severity: "high",
    isSuper: true,
    description:
      "Governing law, venue selection, and dispute resolution provisions are structured to give one party a significant procedural or substantive advantage in any dispute, including requiring litigation in a distant or unfavorable jurisdiction.",
  },
  {
    reasonCode: "CONTRACT_REMEDY_BLOCK",
    title: "Remedy Block",
    category: "super",
    severity: "critical",
    isSuper: true,
    description:
      "Limitation of liability, exclusive remedy, and waiver provisions combine to eliminate all practical remedies for one party in the event of breach, leaving the aggrieved party with no meaningful recourse.",
  },
];

// ─── COMBINED REGISTRY ─────────────────────────────────────────

export const CONTRACT_DETECTORS: readonly ContractDetectorEntry[] = [
  ...coreDetectors,
  ...superDetectors,
] as const;

export const INACTIVE_CONTRACT_DETECTOR_CODES: ReadonlySet<string> = new Set([
  "CONTRACT_WARRANTY_DISCLAIMER_OVERREACH",
  "CONTRACT_SILENT_ASSIGNMENT",
  "CONTRACT_SURVIVAL_OVERREACH",
  "CONTRACT_IP_ASSIGNMENT_OVERREACH",
  "CONTRACT_RESTRICTIVE_COVENANT_OVERBREADTH",
  "CONTRACT_GENRE_PURPOSE_DEVIATION",
]);

export const ACTIVE_CONTRACT_DETECTORS: readonly ContractDetectorEntry[] =
  CONTRACT_DETECTORS.filter(
    (detector) => !INACTIVE_CONTRACT_DETECTOR_CODES.has(detector.reasonCode)
  );

export const CONTRACT_DETECTOR_MAP: ReadonlyMap<string, ContractDetectorEntry> = new Map(
  CONTRACT_DETECTORS.map((d) => [d.reasonCode, d])
);

export const CONTRACT_CORE_COUNT = coreDetectors.length;
export const CONTRACT_SUPER_COUNT = superDetectors.length;
export const CONTRACT_TOTAL_COUNT = CONTRACT_DETECTORS.length;
