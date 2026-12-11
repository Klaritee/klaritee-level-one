import { generateNegotiationPlan } from "../negotiation/generateNegotiationPlan";
import { runContractLens } from "../runContractLens";

const SAMPLE_CONTRACT = `
ARTICLE I Definitions
"Vendor" means Acme Corporation.
"Customer" means Beta Industries.
"Services" means consulting services described in Exhibit A.

ARTICLE II Obligations
The Vendor shall deliver all Services within 30 days.
The Vendor shall indemnify the Customer against any and all claims arising from the Services.
The Customer shall pay $150,000 upon execution.

ARTICLE III Term
This Agreement automatically renews for successive one-year terms.

ARTICLE IV Liability
The Vendor disclaims all liability for data loss. The Vendor shall host and process Customer data.
See Section 99 for additional terms.
`;

describe("generateNegotiationPlan", () => {
  const result = runContractLens(SAMPLE_CONTRACT);
  const plan = generateNegotiationPlan(result.findings, result.score, result.model);

  it("categorizes findings into priority/recommended/optional", () => {
    expect(Array.isArray(plan.priority)).toBe(true);
    expect(Array.isArray(plan.recommended)).toBe(true);
    expect(Array.isArray(plan.optional)).toBe(true);
  });

  it("places critical findings in priority", () => {
    const criticalFindings = result.findings.filter((f) => f.severity === "CRITICAL");
    if (criticalFindings.length > 0) {
      expect(plan.priority.length).toBeGreaterThan(0);
      for (const item of plan.priority) {
        const finding = result.findings.find((f) =>
          f.occurrences.some((o) => o.id === item.findingId) || f.code === item.reasonCode
        );
        expect(finding).toBeDefined();
      }
    }
  });

  it("produces concrete ask language, not generic review language", () => {
    const allItems = [...plan.priority, ...plan.recommended, ...plan.optional];
    for (const item of allItems) {
      expect(item.ask).toBeTruthy();
      expect(item.ask.length).toBeGreaterThan(20);
      // Should not be generic
      expect(item.ask.toLowerCase()).not.toBe("review this clause");
    }
  });

  it("sets overallLeverage based on power balance", () => {
    expect(["strong", "moderate", "weak"]).toContain(plan.overallLeverage);
  });

  it("each item has a sourceSpan and category", () => {
    const allItems = [...plan.priority, ...plan.recommended, ...plan.optional];
    for (const item of allItems) {
      expect(item.sourceSpan).toBeDefined();
      expect(item.category).toBeTruthy();
      expect(item.reasonCode).toBeTruthy();
      expect(item.issue).toBeTruthy();
      expect(item.rationale).toBeTruthy();
    }
  });

  it("total items <= total findings", () => {
    const total = plan.priority.length + plan.recommended.length + plan.optional.length;
    expect(total).toBeLessThanOrEqual(result.findings.length);
  });
});
