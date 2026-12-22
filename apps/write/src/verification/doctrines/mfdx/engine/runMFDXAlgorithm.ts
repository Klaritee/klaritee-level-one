import type { MfdxAlgorithmInputs } from '../contracts/inputs';
import { computeIntentDensity } from '../algorithms/id/computeIntentDensity';
import { computeMeaningFriction } from '../algorithms/mf/computeMeaningFriction';
import { computeMFDXBase } from '../rollup/computeMFDXBase';
import { computeMFDXFinal } from '../rollup/computeMFDXFinal';
import { computeMFDXDelta } from '../algorithms/advanced/computeMFDXDelta';
import { computeDragCoefficient } from '../algorithms/advanced/computeDragCoefficient';
import { computeNetTransferProbability } from '../algorithms/advanced/computeNetTransferProbability';
import { computeTradeoffDetector } from '../algorithms/advanced/computeTradeoffDetector';

export function runMFDXAlgorithm(inputs: MfdxAlgorithmInputs) {
  const intentDensity = computeIntentDensity(inputs.intent);
  const meaningFriction = computeMeaningFriction(inputs.friction);
  const base = computeMFDXBase(intentDensity, meaningFriction);
  const mfdx = computeMFDXFinal({ base, edgeType: inputs.edgeType, friction: meaningFriction });
  const DELTA = computeMFDXDelta(inputs.previousMfdx ?? base, mfdx);
  const DRAG = computeDragCoefficient(meaningFriction, intentDensity);
  const NET_TRANSFER = computeNetTransferProbability(mfdx);
  const TRADEOFF = computeTradeoffDetector({ intentGain: Math.max(0, intentDensity - 0.3), frictionGain: Math.max(0, meaningFriction - 0.3) });
  return { intentDensity, meaningFriction, mfdx, DELTA, DRAG, NET_TRANSFER, TRADEOFF };
}
