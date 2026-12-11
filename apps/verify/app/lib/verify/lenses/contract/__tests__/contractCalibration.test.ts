import type { ContractFinding, ContractModel } from "../types";
import { runContractLens, applyContractTolerance } from "../runContractLens";
import { getContractScoringProfile } from "../scoring/contractScoringProfile";
import { scoreContractLens } from "../scoring/scoreContractLens";
import { getContractToleranceProfile, getToleranceOutcome } from "../tolerance";
import { runContractEvaluationPipeline } from "../runContractEvaluationPipeline";

const mockModel: ContractModel = {
  parties: [],
  sections: [],
  definitions: [],
  obligations: [],
  rights: [],
  remedies: [],
  economics: [],
  timelineEvents: [],
  crossReferences: [],
};

function finding(overrides: Partial<ContractFinding>): ContractFinding {
  return {
    code: "CONTRACT_PAYMENT_TRIGGER_AMBIGUITY",
    severity: "HIGH",
    severity_raw: 80,
    why: "test finding",
    evidence: [],
    tags: [],
    occurrences: [],
    contractCategory: "economic",
    ...overrides,
  };
}

describe("contract calibration", () => {
  it("defaults contract type to general in runner", () => {
    const result = runContractLens("General agreement between Alpha and Beta.");
    expect(result.contractType).toBe("general");
    expect(result.score.contractType).toBe("general");
  });

  it("keeps NDA economic clause-creep detectors active at low tolerance", () => {
    const calibrated = applyContractTolerance([
      finding({ code: "CONTRACT_PAYMENT_FRONTLOAD_RISK", contractCategory: "super", severity: "CRITICAL" }),
      finding({ code: "CONTRACT_DELIVERABLE_PAYMENT_MISMATCH", severity: "HIGH" }),
    ], "nda");

    expect(calibrated).toHaveLength(2);
    expect(calibrated[0].adjustedSeverity).toBe("LOW");
    expect(calibrated[1].adjustedSeverity).toBe("LOW");
  });

  it("clamps severity to the contract tolerance maximum", () => {
    const outcome = getToleranceOutcome("CONTRACT_NOTICE_WINDOW_CONFLICT", "msa", "critical");
    expect(outcome.suppressed).toBe(false);
    expect(outcome.adjustedSeverity).toBe("high");
    expect(outcome.clamped).toBe(true);
    expect(outcome.withinTolerance).toBe(false);
  });

  it("selects contract-specific scoring profiles", () => {
    expect(getContractScoringProfile("nda").contractType).toBe("nda");
    expect(getContractScoringProfile("non_compete").dimensionWeights.temporal).toBe(0.38);
  });

  it("uses adjusted severity and contract weights in scoring", () => {
    const result = scoreContractLens([
      finding({
        code: "CONTRACT_AUTO_RENEWAL_AMBIGUITY",
        contractCategory: "temporal",
        severity: "CRITICAL",
        adjustedSeverity: "MED",
      }),
    ], mockModel, "non_compete");

    expect(result.dimensions.temporal).toBe(79);
    expect(result.composite).toBe(92);
    expect(result.expectedRanges.composite).toEqual([68, 82]);
  });

  it("exposes NDA low-tolerance clause creep and non-compete profile lookup", () => {
    expect(getContractToleranceProfile("nda").suppressedDetectors).toHaveLength(0);
    expect(getContractToleranceProfile("nda").tolerances.CONTRACT_PAYMENT_FRONTLOAD_RISK).toBe("low");
    expect(getContractToleranceProfile("non_compete").contractType).toBe("non_compete");
  });

  it("passes contract type through the evaluation pipeline", async () => {
    const result = await runContractEvaluationPipeline({
      documentText: "CONFIDENTIALITY AGREEMENT between Alpha and Beta. Customer shall pay upon execution.",
      contractType: "nda",
    });

    expect(result.contractType).toBe("nda");
    expect(result.score.contractType).toBe("nda");
  });
});
