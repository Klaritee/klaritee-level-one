// app/lib/verify/lenses/contract/negotiation/generateNegotiationPlan.ts
// Deterministic negotiation plan from findings + score + model.
// No LLM — ask language is a lookup table per reason code.

import type {
  ContractFinding,
  ContractModel,
  ContractCategory,
  SourceSpan,
} from "../types";
import type { ContractScoreOutput } from "../scoring/scoreContractLens";

export type NegotiationItem = {
  findingId: string;
  reasonCode: string;
  issue: string;
  ask: string;
  rationale: string;
  sourceSpan: SourceSpan;
  category: ContractCategory;
};

export type NegotiationPlan = {
  priority: NegotiationItem[];
  recommended: NegotiationItem[];
  optional: NegotiationItem[];
  overallLeverage: "strong" | "moderate" | "weak";
};

// ─── ASK LOOKUP TABLE ────────────────────────────────────────
// Every reason code maps to a concrete, specific negotiation ask.

const ASK_TABLE: Record<string, { ask: string; rationale: string }> = {
  // Structural
  CONTRACT_INTERNAL_CONTRADICTION: {
    ask: "Resolve contradictory provisions by amending the conflicting clause to align with the intended obligation",
    rationale: "Contradictions create ambiguity that either party could exploit in a dispute",
  },
  CONTRACT_SCOPE_DRIFT: {
    ask: "Limit scope to the definitions section and require a signed change order for any expansion",
    rationale: "Unchecked scope expansion leads to uncompensated work and unclear deliverables",
  },
  CONTRACT_DEFINITION_INCONSISTENCY: {
    ask: "Align all usage of the defined term with the definitions section or add explicit carve-outs",
    rationale: "Inconsistent definitions create ambiguity about what was actually agreed",
  },
  CONTRACT_REFERENCE_BREAK: {
    ask: "Update or remove the broken cross-reference to point to the correct section",
    rationale: "Broken references may void the provision that relies on them",
  },
  CONTRACT_AMBIGUOUS_TERM_USAGE: {
    ask: "Define the ambiguous term explicitly in the definitions section",
    rationale: "Undefined terms are interpreted by a court, not by the parties' intent",
  },

  // Obligation
  CONTRACT_OBLIGATION_ASYMMETRY: {
    ask: "Add reciprocal obligations for the party with fewer duties, or add consideration to justify the imbalance",
    rationale: "Extreme obligation imbalance may indicate unconscionability",
  },
  CONTRACT_UNILATERAL_TERMINATION_POWER: {
    ask: "Add mutual termination for convenience with 30-day written notice for both parties",
    rationale: "One-sided exit rights create lock-in and unequal bargaining power",
  },
  CONTRACT_MUTUALITY_FAILURE: {
    ask: "Add reciprocal rights to match the unilateral provision, or remove the right entirely",
    rationale: "One-sided rights create power imbalances that escalate during disputes",
  },
  CONTRACT_PERFORMANCE_WITHOUT_COUNTERPART: {
    ask: "Add an enabling obligation for the counterparty (e.g., provide access, cooperate, furnish data)",
    rationale: "Performance obligations without counterpart support may be impossible to fulfill",
  },
  CONTRACT_OBLIGATION_TRIGGER_MISSING: {
    ask: "Add a clear triggering event or condition precedent for the obligation",
    rationale: "Obligations without triggers create ambiguity about when they activate",
  },

  // Liability
  CONTRACT_UNLIMITED_LIABILITY: {
    ask: "Cap aggregate liability at 12 months of fees paid under the agreement for each party",
    rationale: "Unlimited liability exposes the business to potentially existential financial risk",
  },
  CONTRACT_INDEMNITY_ASYMMETRY: {
    ask: "Add reciprocal indemnity obligations or narrow the one-sided indemnity to direct damages only",
    rationale: "Asymmetric indemnity shifts disproportionate risk to one party",
  },
  CONTRACT_LIABILITY_CAP_IMBALANCE: {
    ask: "Equalize liability caps for both parties or justify the difference with proportionate risk allocation",
    rationale: "Imbalanced caps mean one party bears disproportionate financial risk",
  },
  CONTRACT_INDEMNITY_SCOPE_EXPANSION: {
    ask: "Limit indemnity to direct damages and exclude consequential, punitive, and speculative losses",
    rationale: "Broad indemnity scope can create exposure far exceeding the contract value",
  },
  CONTRACT_REMEDY_WITHOUT_TRIGGER: {
    ask: "Add explicit breach conditions that must occur before the remedy becomes available",
    rationale: "Remedies without triggers can be exercised arbitrarily",
  },

  // Economic
  CONTRACT_PAYMENT_TRIGGER_AMBIGUITY: {
    ask: "Define payment milestones with specific, measurable completion criteria",
    rationale: "Ambiguous payment triggers lead to disputes about when payment is actually owed",
  },
  CONTRACT_DELIVERABLE_PAYMENT_MISMATCH: {
    ask: "Align the payment schedule to deliverable milestones — pay on acceptance, not before delivery",
    rationale: "Misaligned schedules create periods of disproportionate financial exposure",
  },
  CONTRACT_COMPENSATION_SCOPE_DRIFT: {
    ask: "Add a change order mechanism that adjusts pricing when scope expands beyond the original statement of work",
    rationale: "Scope expansion without compensation adjustment leads to uncompensated work",
  },
  CONTRACT_PRICE_ESCALATION_UNDEFINED: {
    ask: "Add a price adjustment formula tied to CPI or a fixed annual cap (e.g., not to exceed 3% per year)",
    rationale: "Multi-year agreements without escalation mechanisms expose one party to inflation risk",
  },
  CONTRACT_FINANCIAL_PENALTY_IMBALANCE: {
    ask: "Add equivalent penalty provisions for both parties, or remove the one-sided penalties",
    rationale: "One-sided penalties create asymmetric consequences for the same types of failures",
  },

  // Temporal
  CONTRACT_DURATION_UNDEFINED: {
    ask: "Add a fixed initial term with explicit expiration date and renewal mechanism",
    rationale: "Undefined duration creates a potentially perpetual commitment with no exit path",
  },
  CONTRACT_AUTO_RENEWAL_AMBIGUITY: {
    ask: "Specify renewal term length, price adjustment on renewal, and opt-out window of at least 60 days",
    rationale: "Ambiguous auto-renewal can trap a party in progressively unfavorable terms",
  },
  CONTRACT_TIMELINE_CONFLICT: {
    ask: "Resolve conflicting timelines by establishing a single master schedule referenced by all sections",
    rationale: "Conflicting deadlines make contractual compliance impossible",
  },
  CONTRACT_NOTICE_WINDOW_CONFLICT: {
    ask: "Align notice periods with the events they govern — notice must be shorter than the window it controls",
    rationale: "Impossible notice requirements effectively eliminate the right they're meant to protect",
  },
  CONTRACT_EVENT_SEQUENCE_FAILURE: {
    ask: "Reorder payment and delivery events so payment follows acceptance or completion",
    rationale: "Paying before delivery removes the buyer's leverage to ensure satisfactory performance",
  },

  // Super detectors
  CONTRACT_INDEMNITY_EXPLOSION: {
    ask: "Cap indemnity at the total fees paid, exclude third-party claims from scope, and remove defense cost obligation",
    rationale: "Uncapped broad indemnity with third-party claims and defense costs is the #1 driver of contract litigation",
  },
  CONTRACT_LIABILITY_CAP_EVASION: {
    ask: "Limit carve-outs to intentional misconduct only — all other claims must fall under the aggregate cap",
    rationale: "Broad carve-outs render the liability cap meaningless, creating false security",
  },
  CONTRACT_TERMINATION_TRAP: {
    ask: "Add mutual for-convenience termination with 30-day notice and pro-rata refund of prepaid fees",
    rationale: "Termination traps lock parties into agreements they cannot practically exit",
  },
  CONTRACT_PERPETUAL_RENEWAL_TRAP: {
    ask: "Add a 90-day opt-out notice window, cap renewal terms at 1 year, and require written notice of renewal",
    rationale: "Auto-renewal with short notice and long terms creates involuntary commitment extension",
  },
  CONTRACT_SCOPE_EXPANSION_LOOP: {
    ask: "Require mutual written consent for any scope modification and tie all changes to a pricing adjustment",
    rationale: "Unilateral scope modification creates unbounded obligation growth",
  },
  CONTRACT_PAYMENT_FRONTLOAD_RISK: {
    ask: "Restructure payments to milestone-based: 25% on signing, 50% on delivery, 25% on acceptance with full refund on non-delivery",
    rationale: "Upfront payment removes leverage to ensure satisfactory performance",
  },
  CONTRACT_DATA_LIABILITY_VOID: {
    ask: "Add vendor liability for data loss, breach notification within 72 hours, and data breach indemnity",
    rationale: "Disclaimer of data liability by the party controlling data creates unacceptable risk",
  },
  CONTRACT_CONFIDENTIALITY_ASYMMETRY: {
    ask: "Make confidentiality obligations mutual with equal scope, duration, and remedy provisions",
    rationale: "One-sided confidentiality leaves one party's information unprotected",
  },
  CONTRACT_PERFORMANCE_METRIC_VOID: {
    ask: "Define measurable SLAs with uptime percentage, response times, and service credit remedies for failures",
    rationale: "Performance promises without metrics are unenforceable and create dispute risk",
  },
  CONTRACT_FORCE_MAJEURE_OVERREACH: {
    ask: "Limit force majeure to truly unforeseeable events (natural disasters, war, pandemic) and exclude economic conditions and staffing issues",
    rationale: "Overbroad force majeure converts a risk allocation tool into a blanket excuse for non-performance",
  },
  CONTRACT_JURISDICTION_ADVANTAGE: {
    ask: "Allow either party to initiate proceedings in their home jurisdiction or agree to neutral arbitration with remote participation",
    rationale: "Home-court jurisdiction advantage creates a practical barrier to dispute resolution",
  },
  CONTRACT_REMEDY_BLOCK: {
    ask: "Add a damages pathway for material breach — service credits as a sole remedy are inadequate for significant losses",
    rationale: "Exclusive non-monetary remedies eliminate practical recourse for breach",
  },
};

// Default fallback for unknown codes
const DEFAULT_ASK = {
  ask: "Review and negotiate this clause to ensure balanced risk allocation",
  rationale: "This provision creates imbalanced risk that should be addressed before signing",
};

function buildItem(
  finding: ContractFinding,
  idx: number
): NegotiationItem {
  const lookup = ASK_TABLE[finding.code] || DEFAULT_ASK;
  return {
    findingId: finding.occurrences[0]?.id || `finding-${idx}`,
    reasonCode: finding.code,
    issue: finding.why,
    ask: lookup.ask,
    rationale: lookup.rationale,
    sourceSpan: finding.occurrences[0]
      ? {
          start: finding.occurrences[0].start,
          end: finding.occurrences[0].end,
          text: finding.occurrences[0].text,
        }
      : { start: 0, end: 0, text: "" },
    category: finding.contractCategory,
  };
}

export function generateNegotiationPlan(
  findings: ContractFinding[],
  score: ContractScoreOutput,
  _model: ContractModel
): NegotiationPlan {
  const priority: NegotiationItem[] = [];
  const recommended: NegotiationItem[] = [];
  const optional: NegotiationItem[] = [];

  const superCodes = new Set(score.superDetectorsFired);

  for (let i = 0; i < findings.length; i++) {
    const f = findings[i];
    const item = buildItem(f, i);

    // priority = all critical + high super detectors
    if (
      f.severity === "CRITICAL" ||
      (f.severity === "HIGH" && superCodes.has(f.code))
    ) {
      priority.push(item);
    }
    // recommended = all high findings not already in priority
    else if (f.severity === "HIGH") {
      recommended.push(item);
    }
    // optional = all med findings
    else if (f.severity === "MED") {
      optional.push(item);
    }
    // LOW findings: only include if super detector
    else if (f.severity === "LOW" && superCodes.has(f.code)) {
      optional.push(item);
    }
    // LOW non-super findings: not included
  }

  // Overall leverage based on power balance
  const vendorLeverage = score.powerBalance.vendorLeverage;
  let overallLeverage: "strong" | "moderate" | "weak";
  if (vendorLeverage > 65) {
    overallLeverage = "strong";
  } else if (vendorLeverage >= 50) {
    overallLeverage = "moderate";
  } else {
    overallLeverage = "weak";
  }

  return {
    priority,
    recommended,
    optional,
    overallLeverage,
  };
}
