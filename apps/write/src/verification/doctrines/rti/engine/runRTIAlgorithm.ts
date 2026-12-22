import { RTIInputContract } from '../contracts/inputs';
import { RTIAlgorithmOutput } from '../contracts/outputs';
import {
  computeVBA, computeRR, computeAP, computeLFM, computeAR,
  computeAD, computeEP, computeOF, computePV,
} from '../algorithms/computeVariable';

export const runRTIAlgorithm = (input: RTIInputContract): RTIAlgorithmOutput => {
  const vba = computeVBA(input.vba);
  const rr = computeRR(input.rr);
  const ap = computeAP(input.ap);
  const lfm = computeLFM(input.lfm);
  const ar = computeAR(input.ar);
  const ad = computeAD(input.ad);
  const ep = computeEP(input.ep);
  const of_ = computeOF(input.of);
  const pv = computePV(input.pv);

  return { vba, rr, ap, lfm, ar, ad, ep, of: of_, pv };
};
