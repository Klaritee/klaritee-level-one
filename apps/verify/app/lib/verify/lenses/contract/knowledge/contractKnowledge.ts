// app/lib/verify/lenses/contract/knowledge/contractKnowledge.ts
// Reason-code contextual augmentation — structured lookup, not RAG.
// One entry per super detector (12). Simple lookup by reason code.

export type ContractKnowledgeEntry = {
  id: string;
  reasonCodes: string[];
  title: string;
  context: string;
  commonOutcomes: string[];
  negotiationPrecedent: string;
};

const KNOWLEDGE_BASE: ContractKnowledgeEntry[] = [
  {
    id: "K-INDEMNITY-EXPLOSION",
    reasonCodes: ["CONTRACT_INDEMNITY_EXPLOSION"],
    title: "Uncapped Broad Indemnity",
    context:
      "Broad indemnity clauses that combine unlimited scope with third-party claims and defense cost obligations are the single largest driver of commercial contract litigation. In SaaS and technology agreements, these clauses routinely generate claims 10–50x the total contract value when triggered by data breach, IP infringement, or regulatory action.",
    commonOutcomes: [
      "Indemnifying party faces existential financial exposure from a single incident",
      "Insurance coverage disputes arise because the indemnity scope exceeds policy limits",
      "Settlement pressure increases dramatically because defending the claim is itself uncapped",
    ],
    negotiationPrecedent:
      "Standard market practice in enterprise SaaS agreements caps total indemnity at 2x annual fees paid, limits scope to direct damages and specified IP claims, and excludes defense cost obligations or caps them separately. The Cloud Computing Agreement framework (common in Fortune 500 procurement) treats uncapped broad indemnity as a red-line issue requiring VP-level approval.",
  },
  {
    id: "K-LIABILITY-CAP-EVASION",
    reasonCodes: ["CONTRACT_LIABILITY_CAP_EVASION"],
    title: "Liability Cap Rendered Meaningless by Carve-Outs",
    context:
      "A stated liability cap creates the appearance of limited exposure, but when combined with broad carve-outs for indemnity, IP infringement, confidentiality breach, or data protection, the effective exposure can be unlimited. Courts have consistently found that broad carve-outs do not void the cap itself but do create separate unlimited exposure channels.",
    commonOutcomes: [
      "Parties believe they have capped exposure when the practical cap is much higher or nonexistent",
      "Claims are strategically framed to fall within carve-out categories to bypass the cap",
      "Audit and compliance teams miss the effective exposure because the cap headline number looks reasonable",
    ],
    negotiationPrecedent:
      "Market standard limits carve-outs to fraud, willful misconduct, and specific IP indemnity obligations only. Data protection carve-outs, where required by regulation (e.g., GDPR), are typically capped at a separate, higher multiple (e.g., 3x annual fees) rather than left uncapped.",
  },
  {
    id: "K-TERMINATION-TRAP",
    reasonCodes: ["CONTRACT_TERMINATION_TRAP"],
    title: "Termination Provisions That Prevent Practical Exit",
    context:
      "Termination traps combine high exit penalties, forfeiture of prepaid amounts, narrow cure periods, and absence of for-convenience termination to create agreements that are technically terminable but practically inescapable. These structures are common in multi-year technology licensing, managed services, and equipment financing agreements.",
    commonOutcomes: [
      "Party is locked into a deteriorating vendor relationship with no practical exit path",
      "Switching costs escalate over time as data migration complexity increases",
      "Renegotiation leverage is zero because the counterparty knows exit is prohibitively expensive",
    ],
    negotiationPrecedent:
      "Balanced commercial agreements include mutual for-convenience termination with 30–90 day notice, pro-rata refund of prepaid fees for the unexpired portion, and reasonable data portability obligations. The absence of for-convenience termination is widely considered a red flag in enterprise procurement reviews.",
  },
  {
    id: "K-PERPETUAL-RENEWAL",
    reasonCodes: ["CONTRACT_PERPETUAL_RENEWAL_TRAP"],
    title: "Auto-Renewal with Narrow Opt-Out",
    context:
      "Perpetual renewal traps combine automatic renewal with short notification windows (often 30 days before a 12-month renewal), price escalation on renewal, and terms that become progressively less favorable. Parties frequently miss the opt-out window, especially when the notification period falls during holidays or fiscal year-end.",
    commonOutcomes: [
      "Party is inadvertently committed to another term at increased pricing",
      "Budget cycles are disrupted by unexpected renewal obligations",
      "Aggregated multi-year cost significantly exceeds the originally anticipated total",
    ],
    negotiationPrecedent:
      "Standard practice requires a minimum 60–90 day opt-out window with written notice, caps renewal terms at 1 year, and freezes pricing for the first renewal period. Many organizations now require vendor notification of upcoming renewal as a condition of automatic renewal taking effect.",
  },
  {
    id: "K-SCOPE-EXPANSION-LOOP",
    reasonCodes: ["CONTRACT_SCOPE_EXPANSION_LOOP"],
    title: "Unilateral Scope Modification",
    context:
      "Scope expansion provisions that allow one party to add deliverables, services, or obligations without mutual written consent and corresponding price adjustment create unbounded obligation growth. This is particularly common in professional services, consulting, and managed services agreements where scope evolves during performance.",
    commonOutcomes: [
      "Performing party absorbs increasing work volume at the original fixed price",
      "Scope creep causes delivery delays and quality issues across the entire engagement",
      "Disputes arise about whether expanded work was 'within scope' or constitutes a change order",
    ],
    negotiationPrecedent:
      "Standard change order mechanisms require mutual written consent for any scope modification, tie all scope changes to pricing adjustments using agreed rate cards, and define a materiality threshold below which informal adjustments are permitted.",
  },
  {
    id: "K-PAYMENT-FRONTLOAD",
    reasonCodes: ["CONTRACT_PAYMENT_FRONTLOAD_RISK"],
    title: "Upfront Payment Without Performance Security",
    context:
      "Payment structures requiring 50%+ payment before meaningful deliverables remove the paying party's primary leverage mechanism: withholding payment until satisfactory performance. When combined with weak refund provisions or force majeure clauses that excuse non-delivery, the paying party bears nearly all performance risk.",
    commonOutcomes: [
      "Vendor receives payment but underperforms on deliverables with no financial consequence",
      "Recovery of prepaid amounts requires litigation in vendor's preferred jurisdiction",
      "Business case economics collapse if the vendor fails to deliver because prepaid amounts are unrecoverable",
    ],
    negotiationPrecedent:
      "Milestone-based payment structures (25/50/25 or 30/40/30 tied to signing/delivery/acceptance) are market standard for professional services and project-based work. Software licensing typically uses annual in-arrears or quarterly billing. Upfront payments exceeding 25% of total contract value are flagged in most enterprise procurement reviews.",
  },
  {
    id: "K-DATA-LIABILITY-VOID",
    reasonCodes: ["CONTRACT_DATA_LIABILITY_VOID"],
    title: "Data Processing Without Liability Allocation",
    context:
      "When a vendor processes, stores, or transmits personal or sensitive data but disclaims liability for data incidents, the data controller (customer) bears 100% of regulatory, litigation, and reputational risk for the vendor's failures. Under GDPR, CCPA, and similar frameworks, the controller remains primarily liable even when the processor caused the breach.",
    commonOutcomes: [
      "Data breach by vendor triggers regulatory fines that the customer alone must pay",
      "Class action litigation names the customer as the responsible party with no recourse against the vendor",
      "Reputational damage falls entirely on the customer-facing brand",
    ],
    negotiationPrecedent:
      "Standard data processing agreements include vendor liability for breaches caused by vendor's failure to meet agreed security standards, 72-hour breach notification, data breach indemnity capped separately from the general liability cap, and audit rights. These terms are typically non-negotiable in regulated industries.",
  },
  {
    id: "K-CONFIDENTIALITY-ASYMMETRY",
    reasonCodes: ["CONTRACT_CONFIDENTIALITY_ASYMMETRY"],
    title: "One-Sided Confidentiality Protection",
    context:
      "Asymmetric confidentiality obligations leave one party's proprietary information, trade secrets, and business data unprotected while the other party's information receives full contractual protection. This is particularly harmful in technology partnerships, joint development arrangements, and outsourcing relationships where both parties share sensitive information.",
    commonOutcomes: [
      "Unprotected party's trade secrets or customer data are disclosed without contractual remedy",
      "Competitive intelligence shared during the relationship is used against the unprotected party post-termination",
      "Regulatory compliance failures arise when the confidentiality obligations do not meet industry-specific requirements",
    ],
    negotiationPrecedent:
      "Mutual confidentiality with equal scope, equal duration (typically 3–5 years post-termination), and reciprocal remedy provisions is the baseline expectation in commercial agreements. One-sided confidentiality is only standard in specific contexts like unilateral NDAs for pre-acquisition due diligence.",
  },
  {
    id: "K-PERFORMANCE-METRIC-VOID",
    reasonCodes: ["CONTRACT_PERFORMANCE_METRIC_VOID"],
    title: "Performance Promises Without Measurable Standards",
    context:
      "Service level references without measurable thresholds (uptime percentages, response times, resolution deadlines) are effectively unenforceable. When disputes arise about service quality, the absence of objective metrics forces subjective interpretation, which typically favors the party providing the service.",
    commonOutcomes: [
      "Service quality degrades over time with no contractual basis for remediation demands",
      "Dispute resolution becomes a credibility contest rather than a factual analysis",
      "Service credits or termination rights are practically unavailable because the triggering conditions are undefined",
    ],
    negotiationPrecedent:
      "Enterprise SaaS agreements typically specify 99.9%+ uptime SLAs with monthly measurement periods, tiered service credits (5% for 99.0–99.9%, 10% for 98.0–99.0%, termination right below 98.0%), and defined response time commitments by severity level. These are measurable, auditable, and enforceable.",
  },
  {
    id: "K-FORCE-MAJEURE-OVERREACH",
    reasonCodes: ["CONTRACT_FORCE_MAJEURE_OVERREACH"],
    title: "Overbroad Force Majeure",
    context:
      "Force majeure clauses that extend beyond genuinely unforeseeable events (natural disasters, war, pandemic, government action) to include foreseeable commercial risks like economic downturns, staffing difficulties, supply chain delays, or market changes convert a risk allocation mechanism into a blanket excuse for non-performance. Post-COVID, these clauses receive heightened judicial scrutiny.",
    commonOutcomes: [
      "Non-performing party invokes force majeure for commercial inconvenience rather than genuine impossibility",
      "Contract obligations are suspended indefinitely with no termination trigger",
      "Performing party continues obligations while the non-performing party is excused",
    ],
    negotiationPrecedent:
      "Standard force majeure clauses limit coverage to events beyond reasonable control, exclude foreseeable commercial risks, require prompt notice and mitigation efforts, include a longstop date (typically 90–180 days) after which either party may terminate, and do not excuse payment obligations.",
  },
  {
    id: "K-JURISDICTION-ADVANTAGE",
    reasonCodes: ["CONTRACT_JURISDICTION_ADVANTAGE"],
    title: "Home-Court Jurisdiction Advantage",
    context:
      "Governing law and venue provisions that require litigation in the drafting party's home jurisdiction create a practical barrier to dispute resolution. The non-local party faces travel costs, unfamiliar legal systems, potential language barriers, and local judicial tendencies that may favor the home party. This asymmetry often deters legitimate claims entirely.",
    commonOutcomes: [
      "Smaller or distant party abandons meritorious claims because the cost of litigating in the required venue exceeds the claim value",
      "Dispute resolution is delayed by jurisdictional challenges and forum non conveniens motions",
      "Enforcement of any resulting judgment requires additional proceedings in the losing party's home jurisdiction",
    ],
    negotiationPrecedent:
      "Balanced agreements use either neutral arbitration (ICC, AAA, or LCIA rules with remote participation allowed), defendant's jurisdiction for claims below a threshold amount, or mutual agreement on a neutral venue. In international agreements, arbitration with seat in a Convention-signatory jurisdiction is market standard.",
  },
  {
    id: "K-REMEDY-BLOCK",
    reasonCodes: ["CONTRACT_REMEDY_BLOCK"],
    title: "All Practical Remedies Eliminated",
    context:
      "When limitation of liability clauses exclude consequential and indirect damages, exclusive remedy provisions limit recourse to service credits, and waiver provisions eliminate other claims, the combined effect can leave the aggrieved party with no meaningful remedy for material breach. Service credits as a sole remedy are inadequate when the breach causes business losses that significantly exceed the credit amount.",
    commonOutcomes: [
      "Material breach causes significant business loss but the contractual remedy is a token service credit",
      "Aggrieved party has no leverage to demand cure because the penalty for non-cure is negligible",
      "The breaching party has a perverse economic incentive to breach rather than perform",
    ],
    negotiationPrecedent:
      "Balanced agreements preserve a direct damages claim pathway for material breach even when consequential damages are excluded. Service credits function as liquidated damages for minor SLA failures, not as a sole remedy for material breach. Termination rights with pro-rata refund serve as the backstop remedy when service credits are the primary mechanism.",
  },
];

// ─── LOOKUP ──────────────────────────────────────────────────

const INDEX = new Map<string, ContractKnowledgeEntry>();
for (const entry of KNOWLEDGE_BASE) {
  for (const code of entry.reasonCodes) {
    INDEX.set(code, entry);
  }
}

export function getKnowledgeForFinding(
  reasonCode: string
): ContractKnowledgeEntry | null {
  return INDEX.get(reasonCode) ?? null;
}
