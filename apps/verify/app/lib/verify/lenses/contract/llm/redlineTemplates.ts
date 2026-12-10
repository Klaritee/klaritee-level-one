// app/lib/verify/lenses/contract/llm/redlineTemplates.ts
// Deterministic fallback redlines — one per reason code (all 37).
// Used when LLM is unavailable or returns malformed output.

export type TemplateRedline = {
  suggestedClause: string;
  changesSummary: string;
  confidenceReason: string;
};

const TEMPLATES: Record<string, TemplateRedline> = {
  // ─── STRUCTURAL (5) ────────────────────────────────────────

  CONTRACT_INTERNAL_CONTRADICTION: {
    suggestedClause:
      'In the event of any conflict between the provisions of this Agreement, the provision that imposes the greater obligation on the performing party shall prevail, unless the parties agree otherwise in writing referencing this Section.',
    changesSummary:
      'Adds a conflict resolution hierarchy so contradictory provisions have a defined priority order rather than creating unresolvable ambiguity.',
    confidenceReason: 'Template-based fallback — requires review of specific contradicting provisions',
  },
  CONTRACT_SCOPE_DRIFT: {
    suggestedClause:
      'The scope of Services shall be limited to those expressly described in Exhibit A (Statement of Work). Any expansion of scope shall require a mutually executed Change Order specifying the additional Services, timeline impact, and corresponding fee adjustment.',
    changesSummary:
      'Constrains scope to a defined exhibit and requires mutual written consent with price adjustment for any expansion.',
    confidenceReason: 'Template-based fallback — specific scope boundaries must be defined by the parties',
  },
  CONTRACT_DEFINITION_INCONSISTENCY: {
    suggestedClause:
      'All capitalized terms used in this Agreement shall have the meanings ascribed to them in Section [X] (Definitions). Where a term is used in a manner inconsistent with its definition, the definition in Section [X] shall control.',
    changesSummary:
      'Establishes the definitions section as authoritative and resolves inconsistencies in favor of the formal definition.',
    confidenceReason: 'Template-based fallback — specific inconsistent terms must be identified and corrected',
  },
  CONTRACT_REFERENCE_BREAK: {
    suggestedClause:
      'All cross-references in this Agreement shall be updated to reflect the final section numbering. Any reference to a section that has been removed or renumbered shall be deemed to refer to the successor provision addressing the same subject matter.',
    changesSummary:
      'Adds a savings clause for cross-references so broken references resolve to the successor provision rather than voiding the relying clause.',
    confidenceReason: 'Template-based fallback — specific broken references must be individually corrected',
  },
  CONTRACT_AMBIGUOUS_TERM_USAGE: {
    suggestedClause:
      '"[Term]" means [clear definition]. All references to [Term] in this Agreement shall have exclusively this meaning.',
    changesSummary:
      'Adds an explicit definition for the ambiguous term and mandates consistent usage throughout the agreement.',
    confidenceReason: 'Template-based fallback — specific term and definition must be supplied',
  },

  // ─── OBLIGATION (5) ────────────────────────────────────────

  CONTRACT_OBLIGATION_ASYMMETRY: {
    suggestedClause:
      'Each party shall perform its respective obligations as set forth in Schedule [X]. In the event that one party bears materially disproportionate obligations, the other party shall provide proportionate consideration as specified in the applicable Schedule.',
    changesSummary:
      'Requires proportionate consideration when obligations are imbalanced, establishing a fairness baseline.',
    confidenceReason: 'Template-based fallback — specific reciprocal obligations must be negotiated',
  },
  CONTRACT_UNILATERAL_TERMINATION_POWER: {
    suggestedClause:
      'Either party may terminate this Agreement for convenience upon thirty (30) days prior written notice to the other party. Upon such termination, all prepaid fees for the unexpired portion of the current term shall be refunded on a pro-rata basis within thirty (30) days.',
    changesSummary:
      'Converts one-sided termination to mutual for-convenience termination with 30-day notice and pro-rata refund.',
    confidenceReason: 'Template-based fallback — termination mechanics may need adjustment for specific agreement type',
  },
  CONTRACT_MUTUALITY_FAILURE: {
    suggestedClause:
      'The rights and obligations set forth in Section [X] shall apply equally and reciprocally to both parties, mutatis mutandis.',
    changesSummary:
      'Makes the one-sided provision reciprocal by applying it equally to both parties.',
    confidenceReason: 'Template-based fallback — specific provision and reciprocal scope must be reviewed',
  },
  CONTRACT_PERFORMANCE_WITHOUT_COUNTERPART: {
    suggestedClause:
      '[Counterparty] shall provide commercially reasonable cooperation, access, and information necessary to enable [Performing Party] to perform its obligations under this Section, including [specific enabling actions]. Failure to provide such cooperation shall extend the applicable deadline by the period of delay.',
    changesSummary:
      'Adds a counterpart enabling obligation and deadline extension for delays caused by the non-performing party.',
    confidenceReason: 'Template-based fallback — specific enabling actions must be defined',
  },
  CONTRACT_OBLIGATION_TRIGGER_MISSING: {
    suggestedClause:
      'The obligations set forth in this Section shall become effective upon [triggering event or condition precedent], and shall not be enforceable prior to the occurrence of such event.',
    changesSummary:
      'Adds an explicit triggering event so the obligation has a clear activation condition.',
    confidenceReason: 'Template-based fallback — specific trigger event must be defined',
  },

  // ─── LIABILITY (5) ─────────────────────────────────────────

  CONTRACT_UNLIMITED_LIABILITY: {
    suggestedClause:
      "Each party's total aggregate liability under this Agreement shall not exceed an amount equal to twelve (12) months of fees paid or payable under this Agreement. This limitation shall apply regardless of the form of action, whether in contract, tort, strict liability, or otherwise.",
    changesSummary:
      'Caps aggregate liability at 12 months of fees for both parties, applying across all claim types.',
    confidenceReason: 'Template-based fallback — cap amount may need adjustment based on deal economics',
  },
  CONTRACT_INDEMNITY_ASYMMETRY: {
    suggestedClause:
      'Each party shall indemnify, defend, and hold harmless the other party from and against any direct damages arising from (a) the indemnifying party\'s material breach of this Agreement, and (b) the indemnifying party\'s gross negligence or willful misconduct. This indemnity is subject to the aggregate liability cap in Section [X].',
    changesSummary:
      'Makes indemnity mutual, limits scope to direct damages from material breach and misconduct, and subjects it to the liability cap.',
    confidenceReason: 'Template-based fallback — specific indemnity triggers may need adjustment',
  },
  CONTRACT_LIABILITY_CAP_IMBALANCE: {
    suggestedClause:
      "Each party's total aggregate liability shall be subject to the same cap: an amount equal to [X] times the total fees paid or payable under this Agreement during the twelve (12) month period preceding the claim.",
    changesSummary:
      'Equalizes the liability cap for both parties using the same formula and measurement period.',
    confidenceReason: 'Template-based fallback — cap multiplier must be agreed by the parties',
  },
  CONTRACT_INDEMNITY_SCOPE_EXPANSION: {
    suggestedClause:
      'Indemnification obligations under this Section shall be limited to direct damages actually incurred. In no event shall indemnification extend to consequential, indirect, punitive, or speculative damages, lost profits, or damages not proximately caused by the indemnifiable event.',
    changesSummary:
      'Limits indemnity to direct damages and explicitly excludes consequential, indirect, punitive, and speculative damages.',
    confidenceReason: 'Template-based fallback — scope may need carve-outs for regulatory requirements',
  },
  CONTRACT_REMEDY_WITHOUT_TRIGGER: {
    suggestedClause:
      'The remedies described in this Section shall be available only upon the occurrence of a material breach that remains uncured after [X] days written notice specifying the breach in reasonable detail.',
    changesSummary:
      'Adds explicit breach-and-cure preconditions before remedies become available.',
    confidenceReason: 'Template-based fallback — cure period and breach definition must be specified',
  },

  // ─── ECONOMIC (5) ──────────────────────────────────────────

  CONTRACT_PAYMENT_TRIGGER_AMBIGUITY: {
    suggestedClause:
      'Payment of each milestone amount shall be due within thirty (30) days of [Client/Customer] written acceptance of the applicable Deliverable as described in the Acceptance Criteria set forth in Exhibit [X].',
    changesSummary:
      'Ties payment to written acceptance against defined acceptance criteria rather than ambiguous completion.',
    confidenceReason: 'Template-based fallback — specific milestones and acceptance criteria must be defined',
  },
  CONTRACT_DELIVERABLE_PAYMENT_MISMATCH: {
    suggestedClause:
      'The payment schedule shall be aligned with the deliverable milestones as follows: [X]% upon execution, [Y]% upon delivery, and [Z]% upon written acceptance. No payment shall be due prior to the completion of the corresponding deliverable milestone.',
    changesSummary:
      'Restructures payment to follow deliverable milestones so financial exposure aligns with performance.',
    confidenceReason: 'Template-based fallback — specific payment percentages must be negotiated',
  },
  CONTRACT_COMPENSATION_SCOPE_DRIFT: {
    suggestedClause:
      'In the event that the scope of Services is expanded beyond the Statement of Work, the parties shall execute a Change Order specifying the additional Services and the corresponding fee adjustment calculated at the rate card set forth in Exhibit [X].',
    changesSummary:
      'Adds a mandatory change order with rate card pricing for any scope expansion.',
    confidenceReason: 'Template-based fallback — rate card and change order process must be established',
  },
  CONTRACT_PRICE_ESCALATION_UNDEFINED: {
    suggestedClause:
      'Fees for any renewal term shall be adjusted annually by the lesser of (a) the percentage increase in the Consumer Price Index (CPI-U, All Items) for the twelve-month period ending immediately prior to the renewal date, or (b) three percent (3%).',
    changesSummary:
      'Adds a CPI-based price adjustment capped at 3% annually to protect against inflation while limiting escalation.',
    confidenceReason: 'Template-based fallback — index reference and cap percentage may need adjustment',
  },
  CONTRACT_FINANCIAL_PENALTY_IMBALANCE: {
    suggestedClause:
      'Any penalty provisions, including liquidated damages, late payment charges, and performance deductions, shall apply equally to both parties for equivalent failures. Where penalties apply to only one party, the other party shall be subject to a reciprocal penalty of equivalent economic effect.',
    changesSummary:
      'Makes penalty provisions reciprocal so both parties face equivalent consequences for equivalent failures.',
    confidenceReason: 'Template-based fallback — specific penalty amounts must be equalized',
  },

  // ─── TEMPORAL (5) ──────────────────────────────────────────

  CONTRACT_DURATION_UNDEFINED: {
    suggestedClause:
      'This Agreement shall commence on the Effective Date and continue for an initial term of [X] months (the "Initial Term"), unless terminated earlier in accordance with Section [Y]. Upon expiration of the Initial Term, this Agreement shall automatically renew for successive [Z]-month periods unless either party provides written notice of non-renewal at least [N] days prior to the end of the then-current term.',
    changesSummary:
      'Adds a defined initial term with clear expiration and optional auto-renewal with adequate notice period.',
    confidenceReason: 'Template-based fallback — term length and notice period must be specified',
  },
  CONTRACT_AUTO_RENEWAL_AMBIGUITY: {
    suggestedClause:
      'This Agreement shall automatically renew for successive one (1) year periods unless either party provides written notice of non-renewal at least ninety (90) days prior to the end of the then-current term. Fees for renewal terms shall be subject to the price adjustment mechanism in Section [X]. The renewing party shall send written confirmation of the renewal terms at least sixty (60) days prior to renewal.',
    changesSummary:
      'Specifies 1-year renewal terms, 90-day opt-out window, price adjustment on renewal, and written confirmation requirement.',
    confidenceReason: 'Template-based fallback — renewal term length and pricing must be confirmed',
  },
  CONTRACT_TIMELINE_CONFLICT: {
    suggestedClause:
      'In the event of any conflict between timelines specified in different sections of this Agreement, the Master Schedule set forth in Exhibit [X] shall control. All other timeline references shall be interpreted consistently with the Master Schedule.',
    changesSummary:
      'Establishes a single authoritative master schedule to resolve conflicting timeline provisions.',
    confidenceReason: 'Template-based fallback — specific conflicting timelines must be reconciled',
  },
  CONTRACT_NOTICE_WINDOW_CONFLICT: {
    suggestedClause:
      'All notice periods shall be at least [X] business days and shall be measured from the date of delivery (or deemed delivery) of the notice. Where a notice period governs a right of termination, renewal, or amendment, the notice period shall be no less than [Y] days prior to the effective date of the action.',
    changesSummary:
      'Sets minimum notice periods and ensures notice windows are sufficient for the actions they govern.',
    confidenceReason: 'Template-based fallback — specific notice periods must be aligned with the agreement',
  },
  CONTRACT_EVENT_SEQUENCE_FAILURE: {
    suggestedClause:
      'The following events shall occur in the specified order: (1) delivery of the Deliverable; (2) [Client] review and acceptance testing during the Acceptance Period; (3) written acceptance or rejection; (4) payment within [X] days of written acceptance. No later event in this sequence shall be required to occur before the preceding event has been completed.',
    changesSummary:
      'Defines an explicit event sequence ensuring delivery precedes acceptance and acceptance precedes payment.',
    confidenceReason: 'Template-based fallback — specific events and periods must be defined',
  },

  // ─── SUPER DETECTORS (12) ─────────────────────────────────

  CONTRACT_INDEMNITY_EXPLOSION: {
    suggestedClause:
      "Each party's indemnification obligations under this Agreement shall be limited to direct damages and shall not exceed, in the aggregate, the total fees paid or payable under this Agreement during the twelve (12) month period preceding the claim. Third-party claims are included within this cap. Defense costs shall be the responsibility of the indemnifying party but shall count toward the aggregate cap.",
    changesSummary:
      'Caps indemnity at 12 months of fees, includes third-party claims within the cap, and counts defense costs against the cap rather than leaving them uncapped.',
    confidenceReason: 'Template-based fallback — cap amount and defense cost allocation require deal-specific negotiation',
  },
  CONTRACT_LIABILITY_CAP_EVASION: {
    suggestedClause:
      'The aggregate liability cap set forth in Section [X] shall apply to all claims arising under this Agreement, including indemnification claims, with the sole exception of liability arising from (a) fraud or intentional misconduct, or (b) breach of Section [Y] (Confidentiality) up to a separate cap of [Z] times the annual fees.',
    changesSummary:
      'Limits carve-outs to fraud/misconduct and confidentiality (with a separate cap), ensuring the general liability cap is not undermined by broad exceptions.',
    confidenceReason: 'Template-based fallback — carve-out scope and separate cap multiplier require negotiation',
  },
  CONTRACT_TERMINATION_TRAP: {
    suggestedClause:
      'Either party may terminate this Agreement for convenience upon thirty (30) days prior written notice. Upon termination for convenience by either party: (a) all prepaid fees attributable to the unexpired portion of the then-current term shall be refunded within thirty (30) days; (b) [Vendor] shall provide commercially reasonable data export assistance for a period of sixty (60) days following termination; and (c) neither party shall be subject to early termination penalties.',
    changesSummary:
      'Adds mutual for-convenience termination with 30-day notice, pro-rata refund, data portability assistance, and no early termination penalties.',
    confidenceReason: 'Template-based fallback — refund mechanics and transition assistance scope need deal-specific review',
  },
  CONTRACT_PERPETUAL_RENEWAL_TRAP: {
    suggestedClause:
      'This Agreement shall renew for successive one (1) year terms unless either party provides written notice of non-renewal at least ninety (90) days prior to the end of the then-current term. Fees for renewal terms shall not increase by more than three percent (3%) per annum. [Vendor] shall provide written notice of the upcoming renewal date and any fee changes at least one hundred twenty (120) days prior to the renewal date.',
    changesSummary:
      'Limits renewal to 1-year terms, requires 90-day opt-out, caps fee increases at 3%, and mandates vendor notification of upcoming renewal.',
    confidenceReason: 'Template-based fallback — fee cap and notification requirements may need adjustment',
  },
  CONTRACT_SCOPE_EXPANSION_LOOP: {
    suggestedClause:
      'No modification to the scope of Services shall be effective unless set forth in a Change Order signed by authorized representatives of both parties. Each Change Order shall specify: (a) the additional or modified Services; (b) the impact on timeline; (c) the additional fees calculated at the rate card in Exhibit [X]; and (d) any impact on other terms of this Agreement.',
    changesSummary:
      'Requires mutual written consent via formal Change Order for all scope modifications, with mandatory pricing adjustment and timeline impact assessment.',
    confidenceReason: 'Template-based fallback — change order process and rate card must be established',
  },
  CONTRACT_PAYMENT_FRONTLOAD_RISK: {
    suggestedClause:
      'Fees shall be payable as follows: twenty-five percent (25%) upon execution of this Agreement; fifty percent (50%) upon delivery of the Deliverables; and twenty-five percent (25%) upon written acceptance. In the event of non-delivery, [Client] shall be entitled to a full refund of all amounts paid within thirty (30) days of written demand.',
    changesSummary:
      'Restructures from upfront payment to milestone-based (25/50/25) with full refund right for non-delivery.',
    confidenceReason: 'Template-based fallback — payment percentages and milestone definitions need deal-specific review',
  },
  CONTRACT_DATA_LIABILITY_VOID: {
    suggestedClause:
      '[Vendor] shall be liable for any data breach, loss, or unauthorized disclosure resulting from [Vendor]\'s failure to maintain the security measures specified in Section [X]. [Vendor] shall notify [Client] of any data breach within seventy-two (72) hours of discovery and shall indemnify [Client] for direct damages arising from such breach, subject to a separate liability cap of [Y] times the annual fees.',
    changesSummary:
      'Adds vendor liability for data incidents, 72-hour breach notification, and a separate data breach indemnity with its own cap.',
    confidenceReason: 'Template-based fallback — security standards and separate cap amount need specification',
  },
  CONTRACT_CONFIDENTIALITY_ASYMMETRY: {
    suggestedClause:
      'Each party (as "Receiving Party") shall hold in confidence all Confidential Information of the other party (as "Disclosing Party") and shall not disclose such information to any third party except as expressly permitted herein. The obligations of this Section shall apply equally to both parties and shall survive termination of this Agreement for a period of three (3) years.',
    changesSummary:
      'Makes confidentiality fully mutual with equal scope, equal exceptions, and a 3-year survival period for both parties.',
    confidenceReason: 'Template-based fallback — survival period and permitted disclosures may need adjustment',
  },
  CONTRACT_PERFORMANCE_METRIC_VOID: {
    suggestedClause:
      '[Vendor] shall maintain the following service levels: (a) System Availability of not less than 99.9% measured monthly, excluding scheduled maintenance; (b) Priority 1 incident response within one (1) hour; (c) Priority 1 incident resolution within four (4) hours. Failure to meet any service level for two (2) consecutive months shall entitle [Client] to service credits equal to five percent (5%) of the monthly fee per percentage point below target.',
    changesSummary:
      'Defines measurable SLAs with specific uptime, response time, and resolution targets, plus service credit remedies for failures.',
    confidenceReason: 'Template-based fallback — specific SLA thresholds and credit amounts need deal-specific calibration',
  },
  CONTRACT_FORCE_MAJEURE_OVERREACH: {
    suggestedClause:
      'Neither party shall be liable for delays or failures in performance resulting solely from events beyond its reasonable control, including natural disasters, acts of war or terrorism, pandemic, or government orders ("Force Majeure Events"). Economic conditions, market changes, staffing difficulties, and supply chain delays shall not constitute Force Majeure Events. The affected party shall provide prompt notice and use commercially reasonable efforts to mitigate. If a Force Majeure Event continues for more than ninety (90) days, either party may terminate this Agreement without penalty.',
    changesSummary:
      'Narrows force majeure to genuinely unforeseeable events, explicitly excludes commercial risks, requires mitigation, and adds a 90-day longstop termination right.',
    confidenceReason: 'Template-based fallback — specific excluded events may need industry-specific adjustment',
  },
  CONTRACT_JURISDICTION_ADVANTAGE: {
    suggestedClause:
      'Any dispute arising out of or relating to this Agreement shall be resolved by binding arbitration administered by [AAA/ICC/LCIA] in accordance with its then-current Commercial Arbitration Rules. The arbitration shall be conducted by a single arbitrator in [neutral city] or, at the election of either party, by videoconference. Each party shall bear its own costs, and the arbitrator shall have authority to award reasonable attorneys\' fees to the prevailing party.',
    changesSummary:
      'Replaces one-sided jurisdiction with neutral arbitration allowing remote participation, eliminating the home-court advantage.',
    confidenceReason: 'Template-based fallback — arbitral institution, seat, and cost allocation need agreement',
  },
  CONTRACT_REMEDY_BLOCK: {
    suggestedClause:
      'Service credits shall serve as the exclusive remedy for minor service level failures as defined in Section [X]. For material breach of this Agreement, the non-breaching party shall retain all remedies available at law or in equity, including the right to recover direct damages and to terminate this Agreement. Nothing in this Section shall limit either party\'s liability for fraud, willful misconduct, or breach of confidentiality.',
    changesSummary:
      'Preserves service credits for minor SLA failures but restores full direct damages pathway for material breach, preventing remedy elimination.',
    confidenceReason: 'Template-based fallback — materiality threshold and preserved remedy scope need specification',
  },
};

export function getTemplateRedline(reasonCode: string): TemplateRedline {
  return TEMPLATES[reasonCode] ?? {
    suggestedClause:
      'The parties shall negotiate in good faith to amend this provision to achieve balanced risk allocation consistent with standard commercial practice.',
    changesSummary:
      'Replaces the flagged provision with a balanced alternative. Specific language requires review of the original clause.',
    confidenceReason: 'Template-based fallback — generic template for unrecognized reason code',
  };
}
