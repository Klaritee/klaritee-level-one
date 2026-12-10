import { runCalibratedPipelineBoundary } from "@/engine/pipeline.calibrated";
import { projectCalibratedResult } from "@/engine/boundary/projectCalibratedResult";
import { runContractEvaluationPipeline } from "@/app/lib/verify/lenses/contract/runContractEvaluationPipeline";
import { runContractLens } from "@/app/lib/verify/lenses/contract/runContractLens";

const SAMPLE = [
  "MASTER SERVICES AGREEMENT",
  "Vendor shall deliver the implementation by March 1.",
  "Customer shall pay all fees within 30 days.",
  "Vendor may terminate this Agreement at any time.",
  "Customer liability is unlimited.",
].join("\n");

test("Verify serializes identical input identically", () => {
  const first = projectCalibratedResult(runCalibratedPipelineBoundary(SAMPLE));
  const second = projectCalibratedResult(runCalibratedPipelineBoundary(SAMPLE));
  expect(Buffer.from(JSON.stringify(first))).toEqual(Buffer.from(JSON.stringify(second)));
});

test("Contracts serializes identical input and options identically", async () => {
  const options = {
    documentText: SAMPLE,
    contractType: "msa" as const,
    includeNegotiationPlan: true,
  };
  const first = await runContractEvaluationPipeline(options);
  const second = await runContractEvaluationPipeline(options);
  expect(Buffer.from(JSON.stringify(first))).toEqual(Buffer.from(JSON.stringify(second)));
  expect(first.receipt.receiptHash).toBe(second.receipt.receiptHash);
});

test("Changing input changes output and restoring input restores output", async () => {
  const changed = SAMPLE.replace("unlimited", "limited");

  const verifyOriginal = projectCalibratedResult(runCalibratedPipelineBoundary(SAMPLE));
  const verifyChanged = projectCalibratedResult(runCalibratedPipelineBoundary(changed));
  const verifyRestored = projectCalibratedResult(runCalibratedPipelineBoundary(SAMPLE));

  expect(Buffer.from(JSON.stringify(verifyChanged))).not.toEqual(
    Buffer.from(JSON.stringify(verifyOriginal))
  );
  expect(Buffer.from(JSON.stringify(verifyRestored))).toEqual(
    Buffer.from(JSON.stringify(verifyOriginal))
  );

  const options = {
    contractType: "msa" as const,
    includeNegotiationPlan: true,
  };
  const contractOriginal = await runContractEvaluationPipeline({
    ...options,
    documentText: SAMPLE,
  });
  const contractChanged = await runContractEvaluationPipeline({
    ...options,
    documentText: changed,
  });
  const contractRestored = await runContractEvaluationPipeline({
    ...options,
    documentText: SAMPLE,
  });

  expect(Buffer.from(JSON.stringify(contractChanged))).not.toEqual(
    Buffer.from(JSON.stringify(contractOriginal))
  );
  expect(Buffer.from(JSON.stringify(contractRestored))).toEqual(
    Buffer.from(JSON.stringify(contractOriginal))
  );
});

test("Contract Lens runs exactly 37 active detectors", () => {
  expect(runContractLens(SAMPLE, "msa").detectorCount).toBe(37);
});
