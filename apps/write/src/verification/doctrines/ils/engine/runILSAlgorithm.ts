import { ILSInputContract } from '../contracts/inputs';
import { ILSAlgorithmOutput } from '../contracts/outputs';
import { computeRG } from '../algorithms/rg/computeRG';
import { computeCO } from '../algorithms/co/computeCO';
import { computeAA } from '../algorithms/aa/computeAA';
import { computeVTF } from '../algorithms/vtf/computeVTF';
import { computeTO } from '../algorithms/to/computeTO';
import { computeSD } from '../algorithms/sd/computeSD';
import { computeGC } from '../algorithms/gc/computeGC';
import { computeCR } from '../algorithms/cr/computeCR';
import { computeIB } from '../algorithms/ib/computeIB';

export const runILSAlgorithm = (input: ILSInputContract): ILSAlgorithmOutput => {
  const rg = computeRG(input.rg);
  const co = computeCO(input.co);
  const aa = computeAA(input.aa);
  const vtf = computeVTF(input.vtf);
  const to = computeTO(input.to);
  const sd = computeSD(input.sd);
  const gc = computeGC(input.gc);
  const cr = computeCR(input.cr);
  const ib = computeIB(input.ib ?? {
    rgScore: rg.score,
    coScore: co.score,
    aaScore: aa.score,
    vtfScore: vtf.score,
    toScore: to.score,
    sdScore: sd.score,
    gcScore: gc.score,
    crScore: cr.score,
    earlyZoneFailureConcentration: (rg.score + aa.score) / 2,
    contradictionDensity: Math.max(rg.score, co.score, cr.score),
    missingTranslationBurden: vtf.score,
    missingContextBurden: co.score,
    structuralGhostIntensity: input.vtf.structuralGhostPenalty,
    categorySpecificityFraudIntensity: input.gc.roleAbstractionDensity,
    unresolvedActionBurden: aa.score,
  });
  return { rg, co, aa, vtf, to, sd, gc, cr, ib };
};
