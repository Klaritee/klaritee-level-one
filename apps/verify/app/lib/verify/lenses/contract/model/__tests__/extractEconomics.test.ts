import { extractEconomics } from "../extractEconomics";
import type { Section } from "../../types";

function makeSection(bodyText: string, id = "section-1"): Section {
  return {
    id,
    number: "1",
    title: "Test",
    level: 1,
    parentId: null,
    bodyText,
    sourceSpan: { start: 0, end: bodyText.length, text: bodyText },
  };
}

describe("extractEconomics", () => {
  it("captures payment amounts with triggers", () => {
    const section = makeSection(
      "The Customer shall pay $50,000 due upon completion of the project."
    );
    const terms = extractEconomics([section]);
    expect(terms.length).toBeGreaterThanOrEqual(1);
    const payment = terms.find((t) => t.type === "payment");
    expect(payment).toBeDefined();
    expect(payment!.amount).toBe("$50,000");
    expect(payment!.trigger).toMatch(/due upon/i);
  });

  it("captures liability caps", () => {
    const section = makeSection(
      "The total liability of the Vendor shall not exceed $1,000,000."
    );
    const terms = extractEconomics([section]);
    const cap = terms.find((t) => t.type === "cap");
    expect(cap).toBeDefined();
    expect(cap!.amount).toMatch(/1,000,000/);
  });

  it("captures penalty language", () => {
    const section = makeSection(
      "A late fee of $500 will be assessed for each day of delay."
    );
    const terms = extractEconomics([section]);
    expect(terms.length).toBeGreaterThanOrEqual(1);
    // Should find the amount and classify as penalty
    const penalty = terms.find((t) => t.type === "penalty");
    expect(penalty).toBeDefined();
  });
});
