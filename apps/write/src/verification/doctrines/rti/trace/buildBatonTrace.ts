import type { BatonTrace } from '../contracts/traceContracts';
import type { RTIBaton, CTSBridge } from '../contracts/baton';

export function buildRTIBatonTrace(baton: RTIBaton, ctsBridge: CTSBridge): BatonTrace {
  return {
    batonFields: {
      exchangeLegitimacyState: { derivedFrom: '0.35*AR + 0.30*VBA + 0.20*AP - 0.15*EP', value: baton.exchangeLegitimacyState },
      askSupportState: { derivedFrom: '0.35*VBA + 0.35*AR + 0.20*LFM - 0.10*AD', value: baton.askSupportState },
      agencyIntegrityState: { derivedFrom: '0.70*AP - 0.20*EP - 0.10*AD', value: baton.agencyIntegrityState },
      frictionProfile: { derivedFrom: '0.40*(1-LFM) + 0.25*EP + 0.15*AD + 0.20*(1-AR)', value: baton.frictionProfile },
      reciprocityDebtState: { derivedFrom: '0.40*EP + 0.30*AD + 0.30*(1-VBA)', value: baton.reciprocityDebtState },
    },
    backwardTraceRefs: {
      qualifiedAbsenceRefs: [...baton.qualifiedAbsenceRefs],
      contradictionRefs: [...baton.contradictionRefs],
      source: 'buildBackwardTraceRefs',
    },
    ctsBridge: {
      exchangeLegitimacyState: ctsBridge.exchangeLegitimacyState,
      askSupportState: ctsBridge.askSupportState,
      agencyIntegrityState: ctsBridge.agencyIntegrityState,
      reciprocityDebtState: ctsBridge.reciprocityDebtState,
      reasonCodeRefs: [...ctsBridge.reasonCodeRefs],
      resolutionClass: ctsBridge.resolutionClass,
      source: 'buildCTSBridge',
    },
  };
}
