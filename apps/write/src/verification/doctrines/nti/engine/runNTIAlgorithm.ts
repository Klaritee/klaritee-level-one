import type { NtiAlgorithmInputs } from '../contracts/inputs';
import { computeTP } from '../algorithms/tp/computeTP';
import { computeTR } from '../algorithms/tr/computeTR';
import { computeTM } from '../algorithms/tm/computeTM';
import { computeTD } from '../algorithms/td/computeTD';
import { computeRS } from '../algorithms/rs/computeRS';
import { computeFT } from '../algorithms/ft/computeFT';
import { computeTF } from '../algorithms/tf/computeTF';
import { computeTS } from '../algorithms/ts/computeTS';
import { computeNTT } from '../algorithms/advanced/computeNTT';
import { computeDTD } from '../algorithms/advanced/computeDTD';
import { computeTCP } from '../algorithms/advanced/computeTCP';
import { computeTRC } from '../algorithms/advanced/computeTRC';
import { computeTH } from '../algorithms/advanced/computeTH';
import { computeTC } from '../algorithms/advanced/computeTC';
import { computePurposeWeight } from '../algorithms/advanced/computePurposeWeight';
import { computeRelationshipWeight } from '../algorithms/advanced/computeRelationshipWeight';
import { computeEdgeAdjustment } from '../algorithms/advanced/computeEdgeAdjustment';
import { computeNTIDelta } from '../algorithms/advanced/computeNTIDelta';
import { classifyMovementTypes } from '../algorithms/advanced/classifyMovementTypes';
import { computeTradeoffDetector } from '../algorithms/advanced/computeTradeoffDetector';
import { computeNTIBase } from '../rollup/computeNTIBase';
import { computeNTIFinal } from '../rollup/computeNTIFinal';
import { clamp01 } from '../math/clamp01';

export function runNTIAlgorithm(inputs: NtiAlgorithmInputs) {
  const TP = computeTP(inputs.TP);
  const TR = computeTR(inputs.TR);
  const TM = computeTM(inputs.TM);
  const TD = computeTD(inputs.TD);
  const RS = computeRS(inputs.RS);
  const FT = computeFT(inputs.FT);
  const TF = computeTF(inputs.TF);
  const TS = computeTS(inputs.TS);

  const NTT = computeNTT({
    TP: inputs.NTT?.TP ?? TP, TR: inputs.NTT?.TR ?? TR,
    TM: inputs.NTT?.TM ?? TM, TD: inputs.NTT?.TD ?? TD, RS: inputs.NTT?.RS ?? RS,
  });

  const DTD = computeDTD(NTT);

  const TCP = computeTCP({
    presenceDeficit: inputs.TCP?.presenceDeficit ?? (1 - TP),
    relevanceDeficit: inputs.TCP?.relevanceDeficit ?? (1 - TR),
    momentumDeficit: inputs.TCP?.momentumDeficit ?? (1 - TM),
    directionDeficit: inputs.TCP?.directionDeficit ?? (1 - TD),
    structureDeficit: inputs.TCP?.structureDeficit ?? (1 - RS),
  });

  const ntiBase = computeNTIBase({ TP, TR, TM, TD, RS });
  const rawFinal = computeNTIFinal(ntiBase, { FT, TF, TS, TP, TD });

  const purposeWeight = computePurposeWeight(inputs.purpose);
  const relationshipWeight = computeRelationshipWeight(inputs.relationship);
  const weightedFinal = clamp01(rawFinal * ((purposeWeight * 0.50) + (relationshipWeight * 0.50)));
  const ntiFinal = computeEdgeAdjustment(inputs.edgeType ?? 'NONE', weightedFinal);

  const TRC = computeTRC({ ntiEarly: inputs.TRC?.ntiEarly ?? ntiBase, ntiLate: inputs.TRC?.ntiLate ?? ntiFinal });
  const TH = computeTH({ weakOpening: inputs.TH?.weakOpening ?? (1 - TP), persistenceFactor: inputs.TH?.persistenceFactor ?? (1 - TM) });
  const TC = computeTC({ ntiStart: inputs.TC?.ntiStart ?? ntiBase, ntiEnd: inputs.TC?.ntiEnd ?? ntiFinal, unitCount: inputs.TC?.unitCount ?? 1 });

  const DELTA = computeNTIDelta(ntiBase, ntiFinal);
  const MOVEMENT = classifyMovementTypes(DELTA);

  const TRADEOFF = computeTradeoffDetector({
    pressureGain: Math.max(0, TP - 0.5), falseUrgencyIncrease: Math.max(0, FT - 0.3),
    directionGain: Math.max(0, TD - 0.5), resolutionLoss: Math.max(0, 0.5 - RS),
  });

  return { TP, TR, TM, TD, RS, FT, TF, TS, NTT, DTD, TCP, TRC, TH, TC, DELTA, MOVEMENT, TRADEOFF, ntiBase, ntiFinal };
}
