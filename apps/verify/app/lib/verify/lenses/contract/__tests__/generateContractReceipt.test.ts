import crypto from "crypto";
import { generateContractReceipt, type ContractReceiptInput } from "../generateContractReceipt";
import { runContractLens } from "../runContractLens";

const SAMPLE_CONTRACT = `
ARTICLE I Definitions
"Vendor" means Acme Corporation.
"Customer" means Beta Industries.
"Services" means consulting services.

ARTICLE II Obligations
The Vendor shall deliver all Services within 30 days.
The Vendor shall indemnify the Customer against any and all claims.
The Customer shall pay $150,000 upon execution.

ARTICLE III Liability
The Vendor disclaims all liability for data loss.
The Vendor shall host Customer data.
`;

describe("generateContractReceipt", () => {
  const result = runContractLens(SAMPLE_CONTRACT);
  const input: ContractReceiptInput = {
    run_id: "run_test123",
    inputHash: crypto.createHash("sha256").update(SAMPLE_CONTRACT).digest("hex"),
    engineVersion: "0.4.0",
    lens: "contract",
    documentText: SAMPLE_CONTRACT,
    model: result.model,
    findings: result.findings,
    score: result.score,
    runDurationMs: result.runDurationMs,
    timestamp: "2026-03-11T00:00:00.000Z",
  };

  it("produces a receipt with required Executive-compatible fields", () => {
    const receipt = generateContractReceipt(input);
    expect(receipt.run_id).toBe("run_test123");
    expect(receipt.engine_version).toBe("0.4.0");
    expect(receipt.timestamp_utc).toBe("2026-03-11T00:00:00.000Z");
    expect(receipt.input_hash).toBe(input.inputHash);
  });

  it("includes contract-specific summary fields", () => {
    const receipt = generateContractReceipt(input);
    expect(receipt.lens).toBe("contract");
    expect(receipt.composite_score).toBe(result.score.composite);
    expect(receipt.findings_count).toBe(result.findings.length);
    expect(receipt.contractSummary.obligationCount).toBe(result.model.obligations.length);
    expect(receipt.contractSummary.partyCount).toBe(result.model.parties.length);
    expect(Array.isArray(receipt.contractSummary.superDetectorsFired)).toBe(true);
    expect(typeof receipt.contractSummary.powerBalance.vendorLeverage).toBe("number");
    expect(typeof receipt.contractSummary.powerBalance.customerLeverage).toBe("number");
  });

  it("produces a verifiable receiptHash", () => {
    const receipt = generateContractReceipt(input);
    expect(receipt.receiptHash).toBeTruthy();
    expect(receipt.receiptHash.length).toBe(64); // sha256 hex

    // Verify the hash
    const { receiptHash, ...body } = receipt;
    const expected = crypto
      .createHash("sha256")
      .update(JSON.stringify(body))
      .digest("hex");
    expect(receiptHash).toBe(expected);
  });

  it("sets intentConflictCount to 0 when no intent provided", () => {
    const receipt = generateContractReceipt(input);
    expect(receipt.contractSummary.intentConflictCount).toBe(0);
  });

  it("counts intent conflicts when provided", () => {
    const inputWithIntent: ContractReceiptInput = {
      ...input,
      intentResults: [
        { statement: { text: "x", category: "outcome" }, status: "conflict", evidence: "e", sourceSpan: null, explanation: "ex" },
        { statement: { text: "y", category: "outcome" }, status: "match", evidence: "e", sourceSpan: null, explanation: "ex" },
        { statement: { text: "z", category: "outcome" }, status: "conflict", evidence: "e", sourceSpan: null, explanation: "ex" },
      ],
    };
    const receipt = generateContractReceipt(inputWithIntent);
    expect(receipt.contractSummary.intentConflictCount).toBe(2);
  });
});
