import type { MteAlgorithmInputs } from '../contracts/inputs';
import { computeClarity } from '../algorithms/clarity/computeClarity';
import { computeReciprocity } from '../algorithms/reciprocity/computeReciprocity';
import { computeContinuity } from '../algorithms/continuity/computeContinuity';
import { computeEmotion } from '../algorithms/emotion/computeEmotion';
import { computeAction } from '../algorithms/action/computeAction';
import { computePosition } from '../algorithms/position/computePosition';
import { computeTension } from '../algorithms/tension/computeTension';
import { computeEfficiency } from '../algorithms/efficiency/computeEfficiency';
import { computeMTT } from '../algorithms/advanced/computeMTT';
import { computeDMD } from '../algorithms/advanced/computeDMD';
import { computeMTP } from '../algorithms/advanced/computeMTP';
import { computeMRC } from '../algorithms/advanced/computeMRC';
import { computeMH } from '../algorithms/advanced/computeMH';
import { computeMCIProxy } from '../algorithms/advanced/computeMCIProxy';
import { computeMTEDelta } from '../algorithms/advanced/computeMTEDelta';
import { classifyMovementTypes } from '../algorithms/advanced/classifyMovementTypes';
import { computeTradeoffDetector } from '../algorithms/advanced/computeTradeoffDetector';
import { computePingStability } from '../algorithms/advanced/computePingStability';
import { computeEscrowIntegrity } from '../algorithms/advanced/computeEscrowIntegrity';
import { computeCatalystFactor } from '../algorithms/advanced/computeCatalystFactor';
import { computePurposeWeight } from '../algorithms/advanced/computePurposeWeight';
import { computeEdgeAdjustment } from '../algorithms/advanced/computeEdgeAdjustment';
import { computeMTEBase } from '../rollup/computeMTEBase';
import { computeMTEFinal } from '../rollup/computeMTEFinal';
import { clamp01 } from '../math/clamp01';

export function runMTEAlgorithm(inputs: MteAlgorithmInputs) {
  const clarity = computeClarity(inputs.doctrines.ils);
  const reciprocity = computeReciprocity(inputs.doctrines.rti);
  const continuity = computeContinuity(inputs.doctrines.cts);
  const emotion = computeEmotion(inputs.doctrines.esg);
  const action = computeAction(inputs.doctrines.ogc);
  const position = computePosition(inputs.doctrines.rpi);
  const tension = computeTension(inputs.doctrines.nti);
  const efficiency = computeEfficiency(inputs.doctrines.fvr);

  const MTT = computeMTT({ clarity, reciprocity, continuity, emotion, action, position, tension, efficiency });
  const DMD = computeDMD(MTT);
  const mteBase = computeMTEBase({ clarity, reciprocity, continuity, emotion, action, position, tension, efficiency });

  const PING = computePingStability(inputs.replay);
  const ESCROW = computeEscrowIntegrity(inputs.escrow);
  const CATALYST = computeCatalystFactor({ replayStability: PING, escrowIntegrity: ESCROW, mteBase });

  const purposeWeight = computePurposeWeight(inputs.purpose);
  const weightedBase = clamp01(mteBase * purposeWeight);
  const weakestComponent = Math.min(clarity, reciprocity, continuity, emotion, action, position, tension, efficiency);

  const mteFinal = computeEdgeAdjustment(inputs.edgeType ?? 'NONE', computeMTEFinal({ mteBase: weightedBase, replayStability: PING, escrowIntegrity: ESCROW, catalystFactor: CATALYST, weakestComponent }));

  const MTP = computeMTP({ mteBase: mteFinal, replayStability: PING, escrowIntegrity: ESCROW });
  const previous = inputs.previousMte ?? mteBase;
  const DELTA = computeMTEDelta(previous, mteFinal);
  const MOVEMENT = classifyMovementTypes(DELTA);
  const MRC = computeMRC({ mteEarly: previous, mteLate: mteFinal });
  const MH = computeMH({ weakestOpeningComponent: Math.min(clarity, reciprocity, continuity), persistenceFactor: 1 - ESCROW });
  const MCI_PROXY = computeMCIProxy({ action, tension, continuity, startStrength: (clarity + reciprocity + continuity) / 3, endStrength: (action + position + tension + efficiency) / 4, variancePenalty: Math.abs(clarity - efficiency) * 0.10 });
  const TRADEOFF = computeTradeoffDetector({ actionGain: Math.max(0, action - 0.5), continuityLoss: Math.max(0, 0.5 - continuity), tensionGain: Math.max(0, tension - 0.5), efficiencyLoss: Math.max(0, 0.5 - efficiency) });

  return { clarity, reciprocity, continuity, emotion, action, position, tension, efficiency, MTT, DMD, MTP, MRC, MH, MCI_PROXY, DELTA, MOVEMENT, TRADEOFF, PING, ESCROW, CATALYST, mteBase, mteFinal };
}
