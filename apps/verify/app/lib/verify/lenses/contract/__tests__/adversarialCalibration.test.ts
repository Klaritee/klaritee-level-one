import { runContractLens } from "../runContractLens";

const CONTRACT_CASES = {
  nda: {
    type: "nda" as const,
    target: 67,
    text: `
NON-DISCLOSURE AGREEMENT
Disclosing Party may disclose Confidential Information to Receiving Party.
Receiving Party shall keep Confidential Information confidential and shall not disclose it.
Receiving Party shall not solicit or hire any employee of Disclosing Party for 24 months.
All intellectual property conceived during discussions shall be the sole property of Disclosing Party.
Receiving Party shall pay a $25,000 access fee upon execution.
Receiving Party shall indemnify Disclosing Party against all claims arising from this Agreement.
Any dispute must be litigated exclusively in Disclosing Party's home jurisdiction.
`,
  },
  msa: {
    type: "msa" as const,
    target: 61,
    text: `
MASTER SERVICES AGREEMENT
Provider may terminate for any reason with 15 days notice.
Client may terminate only for material breach, subject to a 90-day cure period.
Provider makes no warranties of any kind, express or implied, including merchantability and fitness for a particular purpose.
Provider may assign this Agreement without Client consent.
Provider may adjust service fees annually with 30 days written notice, with no cap on the percentage increase.
Client shall pay $200,000 upon execution.
`,
  },
  saas: {
    type: "saas_license" as const,
    target: 58,
    text: `
SOFTWARE SUBSCRIPTION AGREEMENT
Client shall pay $120,000 upon execution before any go-live or acceptance milestone.
The Software is provided as-is without warranty of any kind. Provider does not guarantee any specific level of uptime, availability, or performance.
Provider may increase fees by up to 15% upon each renewal, effective automatically.
Provider shall host and process Client data. Upon termination, Provider shall have no obligation to return, migrate, or make available Client's data in any format.
Provider's sole obligation shall be to notify Client within a commercially reasonable timeframe following any breach.
`,
  },
  employment: {
    type: "employment" as const,
    target: 49,
    text: `
EMPLOYMENT AGREEMENT
Employer may terminate at any time, with or without cause, with two weeks notice.
Employee may terminate with 60 days written notice.
Employee shall receive a base salary of $165,000 annually, payable bi-weekly.
Employee shall assign to Employer all inventions, works of authorship, improvements, and derivative works whether or not during working hours or using Employer resources.
Employee shall not compete or solicit employees for 24 months following termination.
Any dispute must be resolved in Employer's home jurisdiction.
`,
  },
  nonCompete: {
    type: "non_compete" as const,
    target: 41,
    text: `
NON-COMPETE AGREEMENT
Employee shall not compete for 36 months after termination in software, technology services, data analytics, artificial intelligence, machine learning, cloud computing, or related services anywhere in North America, Europe, or Asia-Pacific.
Employee shall not solicit or hire any employee or customer for 36 months.
This Agreement shall survive termination of employment regardless of the reason for separation.
Any dispute must be litigated exclusively in Company's home jurisdiction.
`,
  },
  licensing: {
    type: "licensing" as const,
    target: 57,
    text: `
LICENSE AGREEMENT
Licensee shall pay $500,000 upon execution.
Licensor may terminate immediately upon any breach by Licensee.
Licensor may assign this Agreement without notice or consent.
All improvements, modifications, or derivative works automatically become the exclusive property of Licensor.
Provider may increase license fees annually with 30 days notice.
`,
  },
  partnership: {
    type: "partnership_jv" as const,
    target: 54,
    text: `
PARTNERSHIP AGREEMENT
Atlas shall contribute $3,000,000 as a capital contribution. Beacon shall contribute $2,000,000 as a capital contribution.
Atlas may admit new partners without Beacon's consent.
Atlas may terminate the venture for convenience. Beacon may terminate only for material breach.
All disputes shall be resolved exclusively in Atlas's home jurisdiction.
`,
  },
  vendor: {
    type: "vendor_procurement" as const,
    target: 51,
    text: `
VENDOR AGREEMENT
Buyer may terminate for convenience with 10 days notice.
Vendor may terminate only for material breach, subject to a 60-day cure period during which services must continue.
Vendor shall indemnify Buyer against all claims. Buyer's indemnity obligations are excluded.
Buyer may withhold payment and apply financial penalties. Vendor has no reciprocal remedy.
`,
  },
};

describe("adversarial contract calibration", () => {
  it.each(Object.entries(CONTRACT_CASES))("keeps %s score within 10 points of the target", (_name, testCase) => {
    const result = runContractLens(testCase.text, testCase.type);
    expect(result.score.composite).toBeGreaterThanOrEqual(testCase.target - 10);
    expect(result.score.composite).toBeLessThanOrEqual(testCase.target + 10);
  });

  it("removes payment frontload false positives for salary and capital contributions", () => {
    const employment = runContractLens(CONTRACT_CASES.employment.text, CONTRACT_CASES.employment.type);
    const partnership = runContractLens(CONTRACT_CASES.partnership.text, CONTRACT_CASES.partnership.type);

    expect(employment.findings.some((finding) => finding.code === "CONTRACT_PAYMENT_FRONTLOAD_RISK")).toBe(false);
    expect(partnership.findings.some((finding) => finding.code === "CONTRACT_PAYMENT_FRONTLOAD_RISK")).toBe(false);
  });

  it("reduces obligation-trigger-missing noise to a clustered finding", () => {
    const result = runContractLens(`
SERVICE AGREEMENT
Vendor shall maintain records.
Vendor shall retain copies.
Vendor shall provide reports.
Vendor shall support audits.
Vendor shall preserve logs.
`, "general");

    const triggerFindings = result.findings.filter((finding) => finding.code === "CONTRACT_OBLIGATION_TRIGGER_MISSING");
    expect(triggerFindings).toHaveLength(1);
    expect(triggerFindings[0].occurrences.length).toBeGreaterThan(3);
  });
});
