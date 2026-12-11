// Tests for party detection — preamble, definitions, between, frequency fallback

import { extractParties } from "../extractParties";
import { extractSections } from "../extractSections";
import { extractDefinitions } from "../extractDefinitions";
import { extractObligations } from "../extractObligations";
import { buildContractModel } from "../buildContractModel";

// ─── Pattern 1: Preamble parenthetical ─────────────────────────

describe("extractParties — preamble parenthetical", () => {
  const contract = `
MASTER SERVICES AGREEMENT

This Agreement is entered into by and between Acme Corp ("Vendor") and Beta Inc ("Customer").

ARTICLE I Scope
Vendor shall provide the Services described in Exhibit A.
Customer shall pay Vendor upon acceptance of each deliverable.
`;

  it("detects both parties from preamble", () => {
    const sections = extractSections(contract);
    const definitions = extractDefinitions(sections);
    const parties = extractParties(contract, sections, definitions);

    expect(parties.length).toBe(2);
    expect(parties.some(p => p.aliases.includes("Vendor"))).toBe(true);
    expect(parties.some(p => p.aliases.includes("Customer"))).toBe(true);
  });

  it("assigns party_a and party_b roles", () => {
    const sections = extractSections(contract);
    const definitions = extractDefinitions(sections);
    const parties = extractParties(contract, sections, definitions);

    expect(parties.some(p => p.role === "party_a")).toBe(true);
    expect(parties.some(p => p.role === "party_b")).toBe(true);
  });

  it("captures the full legal name in name field", () => {
    const sections = extractSections(contract);
    const definitions = extractDefinitions(sections);
    const parties = extractParties(contract, sections, definitions);

    const vendor = parties.find(p => p.aliases.includes("Vendor"))!;
    expect(vendor.name).toContain("Acme");
  });
});

// ─── Pattern 2: Definitions section ────────────────────────────

describe("extractParties — definitions section", () => {
  const contract = `
ARTICLE I Definitions
"Provider" means Alpha Services LLC.
"Client" means Bravo Holdings Inc.
"Services" means the design consulting services described in Exhibit A.

ARTICLE II Scope
Provider shall perform the Services as described in Exhibit A.
Client shall provide timely feedback and approvals.
`;

  it("detects parties from definitions", () => {
    const sections = extractSections(contract);
    const definitions = extractDefinitions(sections);
    const parties = extractParties(contract, sections, definitions);

    expect(parties.length).toBe(2);
    expect(parties.some(p => p.aliases.includes("Provider"))).toBe(true);
    expect(parties.some(p => p.aliases.includes("Client"))).toBe(true);
  });

  it("does not count 'Services' as a party", () => {
    const sections = extractSections(contract);
    const definitions = extractDefinitions(sections);
    const parties = extractParties(contract, sections, definitions);

    expect(parties.every(p => !p.aliases.includes("Services"))).toBe(true);
  });
});

// ─── Pattern 3: Frequency fallback ─────────────────────────────

describe("extractParties — frequency fallback", () => {
  const contract = `
ARTICLE I Scope
Vendor shall provide all services. Vendor shall maintain quality.
Customer shall pay for services. Customer shall provide requirements.
Vendor shall report monthly. Customer shall approve reports.
`;

  it("detects Vendor and Customer from frequency", () => {
    const sections = extractSections(contract);
    const definitions = extractDefinitions(sections);
    const parties = extractParties(contract, sections, definitions);

    expect(parties.length).toBe(2);
    const names = parties.map(p => p.name);
    expect(names).toContain("Vendor");
    expect(names).toContain("Customer");
  });
});

// ─── Obligation attribution after party resolution ──────────────

describe("obligation attribution with resolved parties", () => {
  const contract = `
This Agreement is between MegaCorp Inc ("Vendor") and SmallBiz LLC ("Customer").

ARTICLE I Obligations
Vendor shall deliver the product within 30 days.
Customer shall pay upon delivery.
Vendor shall maintain documentation.
Customer shall provide access to test environment.
`;

  it("attributes obligations to correct parties", () => {
    const model = buildContractModel(contract);

    expect(model.parties.length).toBe(2);

    const vendorObls = model.obligations.filter(o =>
      o.obligor.toLowerCase().includes("vendor")
    );
    const customerObls = model.obligations.filter(o =>
      o.obligor.toLowerCase().includes("customer")
    );
    const unknownObls = model.obligations.filter(o =>
      o.obligor === "unknown"
    );

    expect(vendorObls.length).toBeGreaterThan(0);
    expect(customerObls.length).toBeGreaterThan(0);
    expect(unknownObls.length).toBe(0);
  });

  it("sets obligee to the other party", () => {
    const model = buildContractModel(contract);

    const vendorObl = model.obligations.find(o =>
      o.obligor.toLowerCase().includes("vendor")
    )!;
    expect(vendorObl.obligee.toLowerCase()).toContain("customer");

    const customerObl = model.obligations.find(o =>
      o.obligor.toLowerCase().includes("customer")
    )!;
    expect(customerObl.obligee.toLowerCase()).toContain("vendor");
  });
});

// ─── Full pipeline integration ──────────────────────────────────

describe("party detection in full pipeline", () => {
  const contract = `
AGREEMENT between Acme Corp ("Vendor") and Beta Inc ("Customer").

ARTICLE I Definitions
"Vendor" means Acme Corp.
"Customer" means Beta Inc.

ARTICLE II Indemnification
Vendor shall indemnify Customer from all claims arising from Vendor's negligence.

ARTICLE III Liability
Vendor's liability shall not exceed $50,000. Customer's liability shall not exceed $5,000,000.

ARTICLE IV Termination
Customer may terminate at any time. Vendor may not terminate during the initial term.
`;

  it("returns partyCount: 2", () => {
    const model = buildContractModel(contract);
    expect(model.parties.length).toBe(2);
  });

  it("detects vendor-skewed power balance", () => {
    // Import scoring
    const { runContractLens } = require("../../runContractLens");
    const result = runContractLens(contract);

    // With asymmetric liability, termination, and indemnity — should be vendor-skewed
    expect(result.score.powerBalance.vendorLeverage).toBeGreaterThan(55);
    expect(result.score.powerBalance.customerLeverage).toBeLessThan(45);
  });
});
