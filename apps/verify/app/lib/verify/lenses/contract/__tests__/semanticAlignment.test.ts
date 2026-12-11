// Tests for temporal, negation, and asymmetry awareness in intent matching
import { evaluateSemanticAlignment } from "../intent/matchIntent";
import { matchIntent } from "../intent/matchIntent";
import type { IntentModel, ContractModel, ContractFinding } from "../types";

// ─── evaluateSemanticAlignment unit tests ────────────────────

describe("evaluateSemanticAlignment", () => {
  describe("temporal detection", () => {
    it("payment after delivery vs upon execution → CONFLICT", () => {
      const result = evaluateSemanticAlignment(
        "Payment should only be due after delivery",
        "Vendor shall pay the full fee upon execution of this agreement"
      );
      expect(result.status).toBe("conflict");
      expect(result.reason).toContain("after delivery");
    });

    it("payment after delivery vs after acceptance → no conflict", () => {
      const result = evaluateSemanticAlignment(
        "Payment should be due after delivery",
        "Payment shall be made after acceptance of deliverables"
      );
      expect(result.status).toBeNull();
    });

    it("no temporal language → no conflict (skip check)", () => {
      const result = evaluateSemanticAlignment(
        "Payment should be fair and reasonable",
        "Vendor shall pay the full fee upon execution"
      );
      expect(result.status).toBeNull();
    });
  });

  describe("asymmetry detection", () => {
    it("liability capped equally vs vendor-only cap → CONFLICT", () => {
      const result = evaluateSemanticAlignment(
        "Liability should be capped equally for both parties",
        "Vendor shall not be liable for any amount exceeding the total contract value. Cap applies to vendor only."
      );
      expect(result.status).toBe("conflict");
      expect(result.reason).toContain("mutual");
    });

    it("confidentiality mutual vs customer-only → CONFLICT", () => {
      const result = evaluateSemanticAlignment(
        "Confidentiality should be mutual",
        "Customer shall keep all information confidential"
      );
      expect(result.status).toBe("conflict");
      expect(result.reason).toContain("mutual");
    });

    it("no mutuality keyword → skip asymmetry check", () => {
      const result = evaluateSemanticAlignment(
        "Liability should be capped at $1M",
        "Vendor liability shall not exceed the total contract value"
      );
      // No "mutual/equal/both parties" in intent → no asymmetry check
      expect(result.status).toBeNull();
    });
  });

  describe("negation detection", () => {
    it("intent says 'should not' + clause permits → CONFLICT", () => {
      const result = evaluateSemanticAlignment(
        "Vendor should not subcontract any work",
        "Vendor may subcontract work to approved third parties"
      );
      expect(result.status).toBe("conflict");
      expect(result.reason).toContain("prohibits");
    });
  });
});

// ─── matchIntent integration tests ──────────────────────────

function buildMinimalModel(overrides: Partial<ContractModel> = {}): ContractModel {
  return {
    parties: [],
    sections: [],
    definitions: [],
    obligations: [],
    rights: [],
    timelineEvents: [],
    economics: [],
    crossReferences: [],
    ...overrides,
  } as ContractModel;
}

describe("matchIntent — semantic alignment integration", () => {
  it("payment after delivery vs upon execution obligation → CONFLICT", () => {
    const model = buildMinimalModel({
      obligations: [{
        id: "obl-1",
        obligor: "Customer",
        obligee: "Vendor",
        action: "payment",
        object: "delivery",
        description: "The full payment amount is due upon execution of this agreement, prior to any delivery of services",
        trigger: "execution",
        deadline: "",
        sourceSpan: { start: 0, end: 100, text: "Full payment due upon execution", id: "obl-1" },
      }],
    });

    const intent: IntentModel = {
      statements: [{ text: "Payment should only be due after delivery", category: "outcome" }],
    };

    const results = matchIntent(intent, model, []);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe("conflict");
    expect(results[0].explanation).toContain("after delivery");
  });

  it("payment after delivery vs after acceptance → MATCH", () => {
    const model = buildMinimalModel({
      obligations: [{
        id: "obl-1",
        obligor: "Customer",
        obligee: "Vendor",
        action: "payment",
        object: "delivery",
        description: "Payment is due after acceptance and delivery of all deliverables as specified",
        trigger: "acceptance",
        deadline: "",
        sourceSpan: { start: 0, end: 80, text: "Payment due after acceptance", id: "obl-1" },
      }],
    });

    const intent: IntentModel = {
      statements: [{ text: "Payment should be due after delivery", category: "outcome" }],
    };

    const results = matchIntent(intent, model, []);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe("match");
  });

  it("confidentiality mutual vs one-sided → CONFLICT", () => {
    const model = buildMinimalModel({
      obligations: [{
        id: "obl-conf",
        obligor: "Customer",
        obligee: "Vendor",
        action: "maintain",
        object: "confidentiality",
        description: "Customer shall maintain strict confidentiality regarding all proprietary materials disclosed under this agreement",
        trigger: "",
        deadline: "",
        sourceSpan: { start: 0, end: 100, text: "Customer shall maintain confidentiality", id: "obl-conf" },
      }],
    });

    const intent: IntentModel = {
      statements: [{ text: "Confidentiality should be mutual", category: "outcome" }],
    };

    const results = matchIntent(intent, model, []);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe("conflict");
  });

  it("terminate with 30 days notice vs customer may terminate with 30 days notice → MATCH", () => {
    const model = buildMinimalModel({
      obligations: [{
        id: "obl-term",
        obligor: "Customer",
        obligee: "Vendor",
        action: "terminate",
        object: "agreement",
        description: "Customer may terminate this agreement with 30 days prior written notice",
        trigger: "notice",
        deadline: "30 days",
        sourceSpan: { start: 0, end: 80, text: "Customer may terminate with 30 days notice", id: "obl-term" },
      }],
    });

    const intent: IntentModel = {
      statements: [{ text: "We should be able to terminate with 30 days notice", category: "outcome" }],
    };

    const results = matchIntent(intent, model, []);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe("match");
  });

  it("no temporal language → existing keyword behavior unchanged", () => {
    const model = buildMinimalModel({
      obligations: [{
        id: "obl-gen",
        obligor: "Vendor",
        obligee: "Customer",
        action: "provide",
        object: "support",
        description: "Vendor shall provide 24/7 technical support upon execution",
        trigger: "execution",
        deadline: "",
        sourceSpan: { start: 0, end: 60, text: "Vendor shall provide support", id: "obl-gen" },
      }],
    });

    const intent: IntentModel = {
      statements: [{ text: "We need 24/7 technical support", category: "outcome" }],
    };

    const results = matchIntent(intent, model, []);
    expect(results).toHaveLength(1);
    // No temporal language in intent → temporal check skipped → keyword match proceeds
    expect(results[0].status).toBe("match");
  });
});
