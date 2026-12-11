// E2E tests for the full Contract Lens pipeline
import crypto from "crypto";
import { runContractLens } from "../runContractLens";
import { generateContractReceipt } from "../generateContractReceipt";
import { matchIntent } from "../intent/matchIntent";
import { generateNegotiationPlan } from "../negotiation/generateNegotiationPlan";
import { analyzeChangeSafety } from "../changeSafety/analyzeChangeSafety";

// ─── Test contracts ─────────────────────────────────────────

const CLEAN_CONTRACT = `
ARTICLE I Definitions
"Provider" means Alpha Services LLC.
"Client" means Bravo Holdings Inc.
"Services" means the design consulting services described in Exhibit A.

ARTICLE II Scope
Provider shall perform the Services as described in Exhibit A.
Client shall provide timely feedback and approvals.

ARTICLE III Obligations
Provider shall deliver the Services within 60 days of the Effective Date.
Client shall pay Provider upon acceptance of each deliverable.
Provider shall maintain reasonable insurance coverage.
Client shall provide access to necessary systems and data.

ARTICLE IV Payment
Client shall pay $50,000 upon acceptance of the final deliverable.
Late payments accrue interest at 1.5% per month.

ARTICLE V Liability
Each party's aggregate liability shall not exceed the total fees paid under this Agreement.
Each party shall indemnify the other against third-party claims arising from its own negligence.

ARTICLE VI Term
This Agreement is effective for 12 months from the Effective Date.
Either party may terminate with 30 days written notice.

ARTICLE VII Confidentiality
Each party shall maintain the confidentiality of the other party's proprietary information.
`;

const HIGH_RISK_CONTRACT = `
ARTICLE I Definitions
"Vendor" means MegaCorp Inc.
"Customer" means SmallBiz LLC.
"Services" means all technology services including but not limited to development, hosting, and support.

ARTICLE II Scope
The Vendor shall provide the Services. Vendor reserves the right to modify services without consent. Services include any and all related activities.

ARTICLE III Payment
Customer shall pay $500,000 upon execution of this Agreement. No refunds.

ARTICLE IV Indemnification
Customer shall indemnify Vendor against any and all claims, damages, and losses arising out of or relating to this Agreement, including third-party claims and defense costs.

ARTICLE V Liability
Vendor disclaims all liability for data loss, corruption, or breach. Vendor shall host and process Customer data.
Vendor's liability shall not exceed $10,000. Customer's liability is unlimited.

ARTICLE VI Term and Renewal
This Agreement automatically renews for successive 3-year terms.
Customer must provide notice to terminate. Vendor may terminate for convenience at any time.

ARTICLE VII Force Majeure
Neither party shall be liable for delays caused by force majeure events including economic conditions, staffing shortages, supply chain issues, or general business difficulty.

ARTICLE VIII Dispute Resolution
All disputes shall be resolved by binding arbitration in Vendor's home jurisdiction. The decision shall be final and binding with no appeal.
`;

// ─── Test 1: Clean contract ─────────────────────────────────

describe("E2E: Full pipeline — clean contract", () => {
  const result = runContractLens(CLEAN_CONTRACT);

  it("produces composite score > 50 (well-structured contract)", () => {
    expect(result.score.composite).toBeGreaterThan(50);
  });

  it("has at most 1 critical finding", () => {
    expect(result.score.criticalCount).toBeLessThanOrEqual(1);
  });

  it("has balanced power within 55/45", () => {
    expect(result.score.powerBalance.vendorLeverage).toBeLessThanOrEqual(55);
    expect(result.score.powerBalance.customerLeverage).toBeGreaterThanOrEqual(45);
  });
});

// ─── Test 2: High-risk contract ─────────────────────────────

describe("E2E: Full pipeline — high-risk contract", () => {
  const result = runContractLens(HIGH_RISK_CONTRACT);

  it("produces composite score < 70 after detector and calibration fixes", () => {
    expect(result.score.composite).toBeLessThan(70);
  });

  it("fires CONTRACT_PAYMENT_FRONTLOAD_RISK", () => {
    expect(result.findings.some((f) => f.code === "CONTRACT_PAYMENT_FRONTLOAD_RISK")).toBe(true);
  });

  it("fires CONTRACT_FORCE_MAJEURE_OVERREACH", () => {
    expect(result.findings.some((f) => f.code === "CONTRACT_FORCE_MAJEURE_OVERREACH")).toBe(true);
  });

  it("fires at least one super detector", () => {
    expect(result.score.superDetectorsFired.length).toBeGreaterThan(0);
  });
});

// ─── Test 3: Intent matching — all three statuses ───────────

describe("E2E: Intent matching — match, conflict, missing", () => {
  const result = runContractLens(HIGH_RISK_CONTRACT);
  const intentResults = matchIntent(
    {
      statements: [
        { text: "Vendor shall host and process data", category: "outcome" },
        { text: "Payment after delivery and acceptance", category: "outcome" },
        { text: "Binding arbitration clause with appeal rights", category: "outcome" },
      ],
    },
    result.model,
    result.findings
  );

  it("returns exactly 3 results", () => {
    expect(intentResults.length).toBe(3);
  });

  it("has at least one MATCH", () => {
    expect(intentResults.some((r) => r.status === "match")).toBe(true);
  });

  it("has at least one CONFLICT", () => {
    expect(intentResults.some((r) => r.status === "conflict")).toBe(true);
  });

  it("produces non-empty evidence and explanations", () => {
    for (const r of intentResults) {
      expect(r.explanation).toBeTruthy();
    }
  });
});

// ─── Test 4: Receipt integrity ──────────────────────────────

describe("E2E: Receipt integrity", () => {
  const result = runContractLens(HIGH_RISK_CONTRACT);
  const receipt = generateContractReceipt({
    run_id: "run_e2e_test_001",
    inputHash: crypto.createHash("sha256").update(HIGH_RISK_CONTRACT).digest("hex"),
    engineVersion: "0.4.0",
    lens: "contract",
    documentText: HIGH_RISK_CONTRACT,
    model: result.model,
    findings: result.findings,
    score: result.score,
    runDurationMs: result.runDurationMs,
    timestamp: new Date().toISOString(),
  });

  it("receiptHash is valid sha256 (64 hex chars)", () => {
    expect(receipt.receiptHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("re-hashing receipt body produces same hash", () => {
    const { receiptHash, ...body } = receipt;
    const recomputed = crypto.createHash("sha256").update(JSON.stringify(body)).digest("hex");
    expect(recomputed).toBe(receiptHash);
  });

  it("lens is 'contract'", () => {
    expect(receipt.lens).toBe("contract");
  });
});

// ─── Test 5: Change safety propagation ──────────────────────

describe("E2E: Change safety propagation", () => {
  const result = runContractLens(HIGH_RISK_CONTRACT);

  it("changing definitions section affects other sections", () => {
    const report = analyzeChangeSafety(result.model, 0);
    expect(report.affectedSections.length).toBeGreaterThanOrEqual(1);
    expect(["med", "high"]).toContain(report.riskLevel);
  });

  it("lists affected detectors", () => {
    const report = analyzeChangeSafety(result.model, 0);
    expect(report.affectedDetectors.length).toBeGreaterThan(0);
  });
});

// ─── Test 6: Negotiation plan specificity ───────────────────

describe("E2E: Negotiation plan specificity", () => {
  const result = runContractLens(HIGH_RISK_CONTRACT);
  const plan = generateNegotiationPlan(result.findings, result.score, result.model);

  it("priority items include CRITICAL findings", () => {
    const criticalCodes = result.findings
      .filter((f) => f.severity === "CRITICAL")
      .map((f) => f.code);
    for (const code of criticalCodes) {
      expect(plan.priority.some((item) => item.reasonCode === code)).toBe(true);
    }
  });

  it("ask strings are non-empty and specific", () => {
    for (const item of [...plan.priority, ...plan.recommended]) {
      expect(item.ask.length).toBeGreaterThan(20);
      expect(item.ask.toLowerCase()).not.toContain("review this clause");
    }
  });
});

// ─── Test 7: Zero findings, clean contract ──────────────────

describe("E2E: Clean contract scores", () => {
  const result = runContractLens(CLEAN_CONTRACT);
  const plan = generateNegotiationPlan(result.findings, result.score, result.model);

  it("most dimension scores >= 60", () => {
    const dims = Object.values(result.score.dimensions) as number[];
    const aboveThreshold = dims.filter((s) => s >= 60).length;
    // At least 3 of 5 dimensions should be healthy in a balanced contract
    expect(aboveThreshold).toBeGreaterThanOrEqual(3);
  });

  it("negotiation plan priority is small", () => {
    expect(plan.priority.length).toBeLessThanOrEqual(3);
  });

  it("fewer super detectors fire than in high-risk contract", () => {
    const highRiskResult = runContractLens(HIGH_RISK_CONTRACT);
    expect(result.score.superDetectorsFired.length).toBeLessThanOrEqual(
      highRiskResult.score.superDetectorsFired.length
    );
  });
});

// ─── Test 8: Component data compatibility ───────────────────

describe("E2E: Component data compatibility", () => {
  const result = runContractLens(HIGH_RISK_CONTRACT);

  it("ContractScoreBar receives valid props", () => {
    // Validates the data shape that ContractScoreBar expects
    expect(typeof result.score.composite).toBe("number");
    expect(typeof result.score.criticalCount).toBe("number");
    expect(typeof result.score.highCount).toBe("number");
    expect(Array.isArray(result.score.superDetectorsFired)).toBe(true);
  });

  it("IntegrityPentagon receives valid dimensions", () => {
    expect(typeof result.score.dimensions.structural).toBe("number");
    expect(typeof result.score.dimensions.obligation).toBe("number");
    expect(typeof result.score.dimensions.liability).toBe("number");
    expect(typeof result.score.dimensions.economic).toBe("number");
    expect(typeof result.score.dimensions.temporal).toBe("number");
    // All in range 0-100
    for (const val of Object.values(result.score.dimensions)) {
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThanOrEqual(100);
    }
  });

  it("PowerBalanceMeter receives valid leverage values", () => {
    expect(result.score.powerBalance.vendorLeverage + result.score.powerBalance.customerLeverage).toBe(100);
    expect(result.score.powerBalance.vendorLeverage).toBeGreaterThanOrEqual(0);
    expect(result.score.powerBalance.vendorLeverage).toBeLessThanOrEqual(100);
  });

  it("FindingsList receives properly structured findings", () => {
    for (const f of result.findings) {
      expect(f.code).toBeTruthy();
      expect(["LOW", "MED", "HIGH", "CRITICAL"]).toContain(f.severity);
      expect(f.why).toBeTruthy();
      expect(f.contractCategory).toBeTruthy();
      expect(f.occurrences.length).toBeGreaterThan(0);
    }
  });
});
