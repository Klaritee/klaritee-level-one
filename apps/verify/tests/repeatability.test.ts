import { runCalibratedPipelineBoundary } from "@/engine/pipeline.calibrated";
import { projectCalibratedResult } from "@/engine/boundary/projectCalibratedResult";
import { runContractEvaluationPipeline } from "@/app/lib/verify/lenses/contract/runContractEvaluationPipeline";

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
