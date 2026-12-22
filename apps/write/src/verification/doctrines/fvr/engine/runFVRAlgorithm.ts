import type { FvrAlgorithmInputs } from '../contracts/inputs';
import { computeTF } from '../algorithms/tf/computeTF';
import { computeCF } from '../algorithms/cf/computeCF';
import { computeEF } from '../algorithms/ef/computeEF';
import { computeRF } from '../algorithms/rf/computeRF';
import { computeDF } from '../algorithms/df/computeDF';
import { computeIV } from '../algorithms/iv/computeIV';
import { computeRV } from '../algorithms/rv/computeRV';
import { computeOV } from '../algorithms/ov/computeOV';
import { computeUV } from '../algorithms/uv/computeUV';
import { computeFriction } from '../algorithms/advanced/computeFriction';
import { computeValue } from '../algorithms/advanced/computeValue';
import { computeFVT } from '../algorithms/advanced/computeFVT';
import { computeFvrClassification } from '../algorithms/advanced/computeFvrClassification';
import { computeFVRDelta } from '../algorithms/advanced/computeFVRDelta';
import { computeFVRTradeoffDetector } from '../algorithms/advanced/computeFVRTradeoffDetector';
import { computeEfficiencyPressure } from '../algorithms/advanced/computeEfficiencyPressure';
import { computePurposeWeight } from '../algorithms/advanced/computePurposeWeight';
import { computeRelationshipWeight } from '../algorithms/advanced/computeRelationshipWeight';
import { computeEdgeAdjustment } from '../algorithms/advanced/computeEdgeAdjustment';
import { computeFVRBase } from '../rollup/computeFVRBase';

export function runFVRAlgorithm(inputs: FvrAlgorithmInputs) {
  const TF = computeTF(inputs.TF);
  const CF = computeCF(inputs.CF);
  const EF = computeEF(inputs.EF);
  const RF = computeRF(inputs.RF);
  const DF = computeDF(inputs.DF);
  const IV = computeIV(inputs.IV);
  const RV = computeRV(inputs.RV);
  const OV = computeOV(inputs.OV);
  const UV = computeUV(inputs.UV);

  const friction = computeFriction({ TF, CF, EF, RF, DF });
  const value = computeValue({ IV, RV, OV, UV });
  const rawFvr = computeFVRBase(friction, value);

  const purposeWeight = computePurposeWeight(inputs.purpose);
  const relationshipWeight = computeRelationshipWeight(inputs.relationship);
  const weightedFvr = rawFvr * ((purposeWeight * 0.50) + (relationshipWeight * 0.50));
  const fvr = computeEdgeAdjustment(inputs.edgeType ?? 'NONE', weightedFvr);

  const FVT = computeFVT({ friction: inputs.FVT?.friction ?? friction, value: inputs.FVT?.value ?? value });
  const classification = computeFvrClassification(fvr);
  const DELTA = computeFVRDelta(rawFvr, fvr);
  const TRADEOFF = computeFVRTradeoffDetector({ valueGain: Math.max(0, value - 0.5), frictionGain: Math.max(0, friction - 0.5), uncertaintyReductionGain: Math.max(0, UV - 0.5), relationalRiskGain: Math.max(0, RF - 0.5) });
  const EFFICIENCY_PRESSURE = computeEfficiencyPressure({ friction, value });

  return { TF, CF, EF, RF, DF, IV, RV, OV, UV, friction, value, fvr, FVT, classification, DELTA, TRADEOFF, EFFICIENCY_PRESSURE };
}
