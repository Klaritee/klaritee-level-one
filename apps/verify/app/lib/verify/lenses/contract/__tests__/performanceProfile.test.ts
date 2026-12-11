// Performance profile — measures pipeline stages across three document sizes.
// Reports timing, flags if thresholds exceeded.

import { buildContractModel } from "../model/buildContractModel";
import { runContractLens } from "../runContractLens";
import { scoreContractLens } from "../scoring/scoreContractLens";
import { matchIntent } from "../intent/matchIntent";
import { generateNegotiationPlan } from "../negotiation/generateNegotiationPlan";
import { generateContractReceipt } from "../generateContractReceipt";

// ─── TEST DOCUMENTS ──────────────────────────────────────────

function generateContract(wordCount: number): string {
  const header = `MASTER SERVICES AGREEMENT

This Master Services Agreement ("Agreement") is entered into as of January 1, 2025 ("Effective Date") by and between Acme Corporation, a Delaware corporation ("Company"), and GlobalTech Solutions Inc., a California corporation ("Vendor").

SECTION 1. DEFINITIONS
1.1 "Confidential Information" means all non-public information disclosed by either party.
1.2 "Services" means the software development and maintenance services described in Exhibit A.
1.3 "Deliverables" means all work product created by Vendor in performing the Services.
1.4 "Intellectual Property" means all patents, copyrights, trade secrets, and trademarks.

SECTION 2. SCOPE OF SERVICES
2.1 Vendor shall provide the Services described in Exhibit A (Statement of Work).
2.2 Company shall provide reasonable cooperation and access to systems necessary for Vendor to perform.
2.3 Any changes to the scope of Services shall require mutual written agreement.

SECTION 3. TERM AND TERMINATION
3.1 This Agreement shall commence on the Effective Date and continue for twenty-four (24) months.
3.2 Either party may terminate for cause upon thirty (30) days written notice of material breach that remains uncured.
3.3 Company may terminate for convenience upon ninety (90) days written notice.
3.4 Vendor may not terminate for convenience during the initial term.

SECTION 4. COMPENSATION
4.1 Company shall pay Vendor a total fee of $500,000 payable as follows: 60% upon execution, 20% upon delivery, 20% upon acceptance.
4.2 Payment shall be due within thirty (30) days of invoice.
4.3 Late payments shall accrue interest at 1.5% per month.

SECTION 5. INTELLECTUAL PROPERTY
5.1 All Deliverables shall be works made for hire and owned exclusively by Company.
5.2 Vendor assigns all rights, title, and interest in the Deliverables to Company.

SECTION 6. CONFIDENTIALITY
6.1 Vendor shall maintain the confidentiality of all Company Confidential Information for five (5) years.
6.2 Company shall have no confidentiality obligations with respect to Vendor information.

SECTION 7. INDEMNIFICATION
7.1 Vendor shall indemnify, defend, and hold harmless Company from any and all claims, damages, losses, costs, and expenses (including reasonable attorneys' fees and consequential damages) arising from Vendor's performance of the Services.
7.2 Company shall have no indemnification obligations to Vendor.

SECTION 8. LIABILITY
8.1 Vendor's total aggregate liability shall not exceed the total fees paid under this Agreement.
8.2 Company's total aggregate liability shall not exceed $50,000.
8.3 The foregoing limitations shall not apply to Vendor's indemnification obligations under Section 7.

SECTION 9. DATA PROTECTION
9.1 Vendor shall process Company personal data in accordance with applicable law.
9.2 Vendor disclaims all liability for data loss or data breach occurring in the course of performance.

SECTION 10. DISPUTE RESOLUTION
10.1 This Agreement shall be governed by the laws of the State of New York.
10.2 All disputes shall be resolved exclusively in the courts of New York County, New York.

SECTION 11. MISCELLANEOUS
11.1 This Agreement constitutes the entire agreement between the parties.
11.2 This Agreement may not be amended except by mutual written agreement.
11.3 The failure of either party to enforce any provision shall not constitute a waiver.
`;

  // Pad to target word count
  let doc = header;
  const currentWords = doc.split(/\s+/).length;
  const needed = wordCount - currentWords;
  if (needed > 0) {
    const filler = `
SECTION 12. ADDITIONAL TERMS
The parties acknowledge that additional terms and conditions apply to the performance of Services under this Agreement. Vendor shall comply with all applicable laws and regulations in performing the Services. Company reserves the right to audit Vendor's compliance with this Agreement upon reasonable notice. Vendor shall maintain insurance coverage adequate to cover its obligations. Neither party shall assign this Agreement without prior written consent. Notices shall be delivered in writing to the addresses specified herein. This Agreement may be executed in counterparts. `;
    const fillerWords = filler.split(/\s+/).length;
    const repeats = Math.ceil(needed / fillerWords);
    for (let i = 0; i < repeats; i++) {
      doc += filler;
    }
  }

  return doc;
}

const SMALL_DOC = generateContract(500);
const MEDIUM_DOC = generateContract(3000);
const LARGE_DOC = generateContract(10000);

// ─── PROFILING ───────────────────────────────────────────────

type ProfileResult = {
  label: string;
  modelExtractionMs: number;
  detectorRunMs: number;
  scoringMs: number;
  intentMatchingMs: number;
  negotiationPlanMs: number;
  receiptMs: number;
  totalNoLlmMs: number;
};

function profileDocument(label: string, doc: string): ProfileResult {
  // Model extraction
  const t0 = performance.now();
  const model = buildContractModel(doc);
  const modelExtractionMs = Math.round(performance.now() - t0);

  // Full lens run (includes model + detectors + scoring)
  const t1 = performance.now();
  const result = runContractLens(doc);
  const fullRunMs = Math.round(performance.now() - t1);

  // Scoring only (separate measurement)
  const t2 = performance.now();
  scoreContractLens(result.findings, result.model);
  const scoringMs = Math.round(performance.now() - t2);

  // Detector run = full run - model extraction - scoring (approximate)
  const detectorRunMs = Math.max(0, fullRunMs - modelExtractionMs - scoringMs);

  // Intent matching
  const t3 = performance.now();
  matchIntent(
    { statements: [
      { text: "vendor liability for data breach", category: "outcome" as const },
      { text: "mutual termination rights", category: "outcome" as const },
    ]},
    result.model,
    result.findings
  );
  const intentMatchingMs = Math.round(performance.now() - t3);

  // Negotiation plan
  const t4 = performance.now();
  generateNegotiationPlan(result.findings, result.score, result.model);
  const negotiationPlanMs = Math.round(performance.now() - t4);

  // Receipt
  const t5 = performance.now();
  generateContractReceipt({
    run_id: "perf_test",
    inputHash: "abc123",
    engineVersion: "0.5.0",
    lens: "contract",
    documentText: doc,
    model: result.model,
    findings: result.findings,
    score: result.score,
    runDurationMs: fullRunMs,
    timestamp: new Date().toISOString(),
  });
  const receiptMs = Math.round(performance.now() - t5);

  const totalNoLlmMs = modelExtractionMs + detectorRunMs + scoringMs + intentMatchingMs + negotiationPlanMs + receiptMs;

  return {
    label,
    modelExtractionMs,
    detectorRunMs,
    scoringMs,
    intentMatchingMs,
    negotiationPlanMs,
    receiptMs,
    totalNoLlmMs,
  };
}

describe("Performance Profile", () => {
  const results: ProfileResult[] = [];

  it("profiles small document (~500 words)", () => {
    const r = profileDocument("Small (~500 words)", SMALL_DOC);
    results.push(r);
    expect(r.totalNoLlmMs).toBeDefined();
  });

  it("profiles medium document (~3,000 words)", () => {
    const r = profileDocument("Medium (~3,000 words)", MEDIUM_DOC);
    results.push(r);
    expect(r.totalNoLlmMs).toBeDefined();
  });

  it("profiles large document (~10,000 words)", () => {
    const r = profileDocument("Large (~10,000 words)", LARGE_DOC);
    results.push(r);

    // Flag thresholds
    if (r.modelExtractionMs > 500) {
      console.warn(`⚠ Model extraction exceeded 500ms on large doc: ${r.modelExtractionMs}ms`);
    }
    if (r.detectorRunMs > 1000) {
      console.warn(`⚠ Detector run exceeded 1000ms on large doc: ${r.detectorRunMs}ms`);
    }
    if (r.totalNoLlmMs > 2000) {
      console.warn(`⚠ Total pipeline (no LLM) exceeded 2000ms on large doc: ${r.totalNoLlmMs}ms`);
    }

    expect(r.totalNoLlmMs).toBeDefined();
  });

  afterAll(() => {
    console.log("\n═══ PERFORMANCE PROFILE ═══");
    for (const r of results) {
      console.log(`\n${r.label}:`);
      console.log(`  Model extraction:     ${r.modelExtractionMs}ms`);
      console.log(`  Detector run (37):    ${r.detectorRunMs}ms`);
      console.log(`  Scoring:              ${r.scoringMs}ms`);
      console.log(`  Intent matching:      ${r.intentMatchingMs}ms`);
      console.log(`  Negotiation plan:     ${r.negotiationPlanMs}ms`);
      console.log(`  Receipt:              ${r.receiptMs}ms`);
      console.log(`  Total (no LLM):       ${r.totalNoLlmMs}ms`);
    }
    console.log("\n═══ END PROFILE ═══\n");
  });
});
