import { RTI_RISK_WEIGHTS, RTI_SUPPORT_WEIGHTS } from '../core/constants';
import { clamp01 } from '../../../../scoring/primitives/rti/computeRTIComponents';

export interface RTIFinalResult {
  rtiFinal: number;
  riskModifier: number;
  supportModifier: number;
}

export const computeRTIFinal = (rtiBase: number, ad: number, ep: number, of_: number, pv: number): RTIFinalResult => {
  const riskModifier = RTI_RISK_WEIGHTS.AD * ad + RTI_RISK_WEIGHTS.EP * ep;
  const supportModifier = RTI_SUPPORT_WEIGHTS.OF * of_ + RTI_SUPPORT_WEIGHTS.PV * pv;
  const rtiFinal = clamp01(rtiBase * (1 - riskModifier + supportModifier));
  return { rtiFinal, riskModifier, supportModifier };
};
