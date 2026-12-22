import type { RpiAlgorithmInputs } from '../contracts/inputs';
import { computeRA } from '../algorithms/ra/computeRA';
import { computeCA } from '../algorithms/ca/computeCA';
import { computePR } from '../algorithms/pr/computePR';
import { computeNP } from '../algorithms/np/computeNP';
import { computeTS } from '../algorithms/ts/computeTS';
import { computeSF } from '../algorithms/sf/computeSF';
import { computeFL } from '../algorithms/fl/computeFL';
import { computeMI } from '../algorithms/mi/computeMI';
import { computeRPT } from '../algorithms/advanced/computeRPT';
import { computeDPD } from '../algorithms/advanced/computeDPD';
import { computePCP } from '../algorithms/advanced/computePCP';
import { computePRC } from '../algorithms/advanced/computePRC';
import { computePH } from '../algorithms/advanced/computePH';
import { computePDV } from '../algorithms/advanced/computePDV';
import { computeRelationshipWeight } from '../algorithms/advanced/computeRelationshipWeight';
import { computePurposeWeight } from '../algorithms/advanced/computePurposeWeight';
import { computeEdgeAdjustment } from '../algorithms/advanced/computeEdgeAdjustment';
import { computeRPIDelta } from '../algorithms/advanced/computeRPIDelta';
import { classifyMovementTypes } from '../algorithms/advanced/classifyMovementTypes';
import { computeTradeoffDetector } from '../algorithms/advanced/computeTradeoffDetector';
import { computeRPIBase } from '../rollup/computeRPIBase';
import { computeRPIFinal } from '../rollup/computeRPIFinal';
import { clamp01 } from '../math/clamp01';

export function runRPIAlgorithm(inputs: RpiAlgorithmInputs) {
  const RA = computeRA(inputs.RA);
  const CA = computeCA(inputs.CA);
  const PR = computePR(inputs.PR);
  const NP = computeNP(inputs.NP);
  const TS = computeTS(inputs.TS);
  const SF = computeSF(inputs.SF);
  const FL = computeFL(inputs.FL);
  const MI = computeMI(inputs.MI);

  const RPT = computeRPT({
    RA: inputs.RPT?.RA ?? RA, CA: inputs.RPT?.CA ?? CA,
    PR: inputs.RPT?.PR ?? PR, NP: inputs.RPT?.NP ?? NP, TS: inputs.RPT?.TS ?? TS,
  });

  const DPD = computeDPD(RPT);

  const PCP = computePCP({
    roleDeficit: inputs.PCP?.roleDeficit ?? (1 - RA),
    contextDeficit: inputs.PCP?.contextDeficit ?? (1 - CA),
    powerDeficit: inputs.PCP?.powerDeficit ?? (1 - PR),
    toneDeficit: inputs.PCP?.toneDeficit ?? (1 - NP),
    suppressionDeficit: inputs.PCP?.suppressionDeficit ?? (1 - TS),
  });

  const rpiBase = computeRPIBase({ RA, CA, PR, NP, TS });
  const rawFinal = computeRPIFinal(rpiBase, { SF, FL, MI });

  const relationshipWeight = computeRelationshipWeight(inputs.relationship);
  const purposeWeight = computePurposeWeight(inputs.purpose);

  const weightedFinal = clamp01(rawFinal * ((purposeWeight * 0.50) + (relationshipWeight * 0.50)));
  const rpiFinal = computeEdgeAdjustment(inputs.edgeType ?? 'NONE', weightedFinal);

  const PRC = computePRC({ rpiEarly: inputs.PRC?.rpiEarly ?? rpiBase, rpiLate: inputs.PRC?.rpiLate ?? rpiFinal });
  const PH = computePH({ earlyMispositioning: inputs.PH?.earlyMispositioning ?? (1 - RA), persistenceFactor: inputs.PH?.persistenceFactor ?? (1 - FL) });
  const PDV = computePDV({ rpiStart: inputs.PDV?.rpiStart ?? rpiBase, rpiEnd: inputs.PDV?.rpiEnd ?? rpiFinal, unitCount: inputs.PDV?.unitCount ?? 1 });

  const DELTA = computeRPIDelta(rpiBase, rpiFinal);
  const MOVEMENT = classifyMovementTypes(DELTA);

  const TRADEOFF = computeTradeoffDetector({
    roleGain: Math.max(0, RA - 0.5), toneLoss: Math.max(0, 0.5 - NP),
    contextGain: Math.max(0, CA - 0.5), authorityLoss: Math.max(0, 0.5 - PR),
  });

  return { RA, CA, PR, NP, TS, SF, FL, MI, RPT, DPD, PCP, PRC, PH, PDV, DELTA, MOVEMENT, TRADEOFF, rpiBase, rpiFinal };
}
