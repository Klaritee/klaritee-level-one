import type { EsgAlgorithmInputs } from '../contracts/inputs';
import { computeEP } from '../algorithms/ep/computeEP';
import { computeSF } from '../algorithms/sf/computeSF';
import { computeRMA } from '../algorithms/rma/computeRMA';
import { computeNST } from '../algorithms/nst/computeNST';
import { computeGE } from '../algorithms/ge/computeGE';
import { computeEM } from '../algorithms/em/computeEM';
import { computeEI } from '../algorithms/ei/computeEI';
import { computeEST } from '../algorithms/advanced/computeEST';
import { computeDED } from '../algorithms/advanced/computeDED';
import { computeECP } from '../algorithms/advanced/computeECP';
import { computeERC } from '../algorithms/advanced/computeERC';
import { computeEH } from '../algorithms/advanced/computeEH';
import { computeEGV } from '../algorithms/advanced/computeEGV';
import { computePurposeWeight } from '../algorithms/advanced/computePurposeWeight';
import { computeRelationshipWeight } from '../algorithms/advanced/computeRelationshipWeight';
import { computeTemperatureWeight } from '../algorithms/advanced/computeTemperatureWeight';
import { computeEdgeAdjustment } from '../algorithms/advanced/computeEdgeAdjustment';
import { computeESGDelta } from '../algorithms/advanced/computeESGDelta';
import { classifyMovementTypes } from '../algorithms/advanced/classifyMovementTypes';
import { computeTradeoffDetector } from '../algorithms/advanced/computeTradeoffDetector';
import { computeESGBase } from '../rollup/computeESGBase';
import { computeESGFinal } from '../rollup/computeESGFinal';

export function runESGAlgorithm(inputs: EsgAlgorithmInputs) {
  const EP = computeEP(inputs.EP);
  const SF = computeSF(inputs.SF);
  const RMA = computeRMA(inputs.RMA);
  const NST = computeNST(inputs.NST);
  const GE = computeGE(inputs.GE);
  const EM = computeEM(inputs.EM);
  const EI = computeEI(inputs.EI);

  const contextualEmbedding =
    (inputs.EP.contextualEmbeddingPresence + inputs.SF.timingAlignment + inputs.RMA.pressureRecognitionPresence) / 3;

  const EST = computeEST({
    EP: inputs.EST?.EP ?? EP,
    SF: inputs.EST?.SF ?? SF,
    RMA: inputs.EST?.RMA ?? RMA,
    NST: inputs.EST?.NST ?? NST,
    contextualEmbedding: inputs.EST?.contextualEmbedding ?? contextualEmbedding,
  });

  const DED = computeDED(EST);

  const ECP = computeECP({
    precisionDeficit: inputs.ECP?.precisionDeficit ?? (1 - EP),
    situationalDeficit: inputs.ECP?.situationalDeficit ?? (1 - SF),
    readerDeficit: inputs.ECP?.readerDeficit ?? (1 - RMA),
    authenticityDeficit: inputs.ECP?.authenticityDeficit ?? (1 - NST),
    contextualDeficit: inputs.ECP?.contextualDeficit ?? (1 - contextualEmbedding),
  });

  const esgBase = computeESGBase({ EP, SF, RMA, NST });
  const rawFinal = computeESGFinal(esgBase, { GE, EM, EI });

  const purposeWeight = computePurposeWeight(inputs.purpose);
  const relationshipWeight = computeRelationshipWeight(inputs.relationship);
  const temperatureWeight = computeTemperatureWeight(inputs.temperature);

  const weightedFinal =
    rawFinal *
    ((purposeWeight * 0.35) + (relationshipWeight * 0.35) + (temperatureWeight * 0.30));

  const esgFinal = computeEdgeAdjustment(inputs.edgeType ?? 'NONE', weightedFinal);

  const ERC = computeERC({
    esgEarly: inputs.ERC?.esgEarly ?? esgBase,
    esgLate: inputs.ERC?.esgLate ?? esgFinal,
  });

  const EH = computeEH({
    genericOpeningTone: inputs.EH?.genericOpeningTone ?? GE,
    persistenceFactor: inputs.EH?.persistenceFactor ?? GE,
  });

  const EGV = computeEGV({
    esgStart: inputs.EGV?.esgStart ?? esgBase,
    esgEnd: inputs.EGV?.esgEnd ?? esgFinal,
    unitCount: inputs.EGV?.unitCount ?? 1,
  });

  const DELTA = computeESGDelta(esgBase, esgFinal);
  const MOVEMENT = classifyMovementTypes(DELTA);

  const TRADEOFF = computeTradeoffDetector({
    precisionGain: Math.max(0, EP - 0.5),
    warmthLoss: Math.max(0, GE - 0.3),
    alignmentGain: Math.max(0, SF - 0.5),
    authenticityLoss: Math.max(0, 0.5 - NST),
  });

  return {
    EP, SF, RMA, NST, GE, EM, EI,
    EST, DED, ECP, ERC, EH, EGV,
    DELTA, MOVEMENT, TRADEOFF,
    esgBase, esgFinal,
  };
}
