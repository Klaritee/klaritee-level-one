import type { OgcAlgorithmInputs } from '../contracts/inputs';
import { computeOV } from '../algorithms/ov/computeOV';
import { computeTR } from '../algorithms/tr/computeTR';
import { computeDE } from '../algorithms/de/computeDE';
import { computeCF } from '../algorithms/cf/computeCF';
import { computePS } from '../algorithms/ps/computePS';
import { computeAP } from '../algorithms/ap/computeAP';
import { computeAM } from '../algorithms/am/computeAM';
import { computeOF } from '../algorithms/of/computeOF';
import { computeOGT } from '../algorithms/advanced/computeOGT';
import { computeDGD } from '../algorithms/advanced/computeDGD';
import { computeGCP } from '../algorithms/advanced/computeGCP';
import { computeGRC } from '../algorithms/advanced/computeGRC';
import { computeGH } from '../algorithms/advanced/computeGH';
import { computeAC } from '../algorithms/advanced/computeAC';
import { computePurposeWeight } from '../algorithms/advanced/computePurposeWeight';
import { computeAskBurdenWeight } from '../algorithms/advanced/computeAskBurdenWeight';
import { computeEdgeAdjustment } from '../algorithms/advanced/computeEdgeAdjustment';
import { computeOGCDelta } from '../algorithms/advanced/computeOGCDelta';
import { classifyMovementTypes } from '../algorithms/advanced/classifyMovementTypes';
import { computeTradeoffDetector } from '../algorithms/advanced/computeTradeoffDetector';
import { computeOGCBase } from '../rollup/computeOGCBase';
import { computeOGCFinal } from '../rollup/computeOGCFinal';
import { clamp01 } from '../math/clamp01';

export function runOGCAlgorithm(inputs: OgcAlgorithmInputs) {
  const OV = computeOV(inputs.OV);
  const TR = computeTR(inputs.TR);
  const DE = computeDE(inputs.DE);
  const CF = computeCF(inputs.CF);
  const PS = computePS(inputs.PS);
  const AP = computeAP(inputs.AP);
  const AM = computeAM(inputs.AM);
  const OF = computeOF(inputs.OF);

  const OGT = computeOGT({
    OV: inputs.OGT?.OV ?? OV, TR: inputs.OGT?.TR ?? TR,
    DE: inputs.OGT?.DE ?? DE, CF: inputs.OGT?.CF ?? CF, PS: inputs.OGT?.PS ?? PS,
  });

  const DGD = computeDGD(OGT);

  const GCP = computeGCP({
    outcomeDeficit: inputs.GCP?.outcomeDeficit ?? (1 - OV),
    timingDeficit: inputs.GCP?.timingDeficit ?? (1 - TR),
    executionDeficit: inputs.GCP?.executionDeficit ?? (1 - DE),
    consequenceDeficit: inputs.GCP?.consequenceDeficit ?? (1 - CF),
    pathDeficit: inputs.GCP?.pathDeficit ?? (1 - PS),
  });

  const ogcBase = computeOGCBase({ OV, TR, DE, CF, PS });
  const rawFinal = computeOGCFinal(ogcBase, { AP, AM, OF });

  const purposeWeight = computePurposeWeight(inputs.purpose);
  const burdenRequirement = computeAskBurdenWeight(inputs.askBurden);

  const burdenPenalty = 1 - burdenRequirement;
  const weightedFinal = clamp01(rawFinal * ((purposeWeight * 0.50) + (burdenPenalty * 0.50)));
  const ogcFinal = computeEdgeAdjustment(inputs.edgeType ?? 'NONE', weightedFinal);

  const GRC = computeGRC({ ogcEarly: inputs.GRC?.ogcEarly ?? ogcBase, ogcLate: inputs.GRC?.ogcLate ?? ogcFinal });
  const GH = computeGH({ weakOpeningMomentum: inputs.GH?.weakOpeningMomentum ?? (1 - OV), persistenceFactor: inputs.GH?.persistenceFactor ?? (1 - AM) });
  const AC = computeAC({ ogcStart: inputs.AC?.ogcStart ?? ogcBase, ogcEnd: inputs.AC?.ogcEnd ?? ogcFinal, unitCount: inputs.AC?.unitCount ?? 1 });

  const DELTA = computeOGCDelta(ogcBase, ogcFinal);
  const MOVEMENT = classifyMovementTypes(DELTA);

  const TRADEOFF = computeTradeoffDetector({
    clarityGain: Math.max(0, OV - 0.5), frictionIncrease: Math.max(0, 0.5 - PS),
    timingGain: Math.max(0, TR - 0.5), optionalityIncrease: Math.max(0, 0.5 - AM),
  });

  return { OV, TR, DE, CF, PS, AP, AM, OF, OGT, DGD, GCP, GRC, GH, AC, DELTA, MOVEMENT, TRADEOFF, ogcBase, ogcFinal };
}
