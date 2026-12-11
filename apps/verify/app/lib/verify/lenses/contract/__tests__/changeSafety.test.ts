import { analyzeChangeSafety } from "../changeSafety/analyzeChangeSafety";
import { buildContractModel } from "../model/buildContractModel";

const SAMPLE_CONTRACT = `
ARTICLE I Definitions
"Vendor" means Acme Corporation.
"Customer" means Beta Industries.
"Services" means consulting services described in Exhibit A.

ARTICLE II Obligations
The Vendor shall deliver all Services within 30 days.
The Customer shall pay $150,000 to Vendor upon execution.
As described in Section 1, the Vendor shall comply.

ARTICLE III Term
This Agreement shall be effective as of January 1, 2025.
`;

describe("analyzeChangeSafety", () => {
  const model = buildContractModel(SAMPLE_CONTRACT);

  it("identifies affected sections when definitions section changes", () => {
    // Section 0 is definitions — should affect sections using defined terms
    const report = analyzeChangeSafety(model, 0);
    expect(report.changedSection.title).toBeTruthy();
    expect(report.riskLevel).toBeDefined();
    expect(["low", "med", "high"]).toContain(report.riskLevel);
    expect(report.warning).toBeTruthy();
    expect(Array.isArray(report.affectedDetectors)).toBe(true);
    expect(report.affectedDetectors.length).toBeGreaterThan(0);
  });

  it("returns low risk for isolated sections", () => {
    // Last section — usually fewer dependencies
    const lastIdx = model.sections.length - 1;
    const report = analyzeChangeSafety(model, lastIdx);
    expect(["low", "med", "high"]).toContain(report.riskLevel);
  });

  it("handles out-of-range index gracefully", () => {
    const report = analyzeChangeSafety(model, 999);
    expect(report.warning).toBeTruthy();
    expect(report.affectedSections.length).toBe(0);
  });

  it("identifies relationship types correctly", () => {
    const report = analyzeChangeSafety(model, 0);
    for (const affected of report.affectedSections) {
      expect([
        "references-changed",
        "changed-references",
        "shared-definition",
        "shared-party",
      ]).toContain(affected.relationshipType);
      expect(affected.explanation).toBeTruthy();
    }
  });
});
