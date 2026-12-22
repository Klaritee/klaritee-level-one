import { CTSBridge, RTIBaton } from '../contracts/baton';

export const buildCTSBridge = (baton: RTIBaton): CTSBridge => ({
  upstreamDoctrineId: 'RTI',
  exchangeLegitimacyState: baton.exchangeLegitimacyState,
  askSupportState: baton.askSupportState,
  agencyIntegrityState: baton.agencyIntegrityState,
  reciprocityDebtState: baton.reciprocityDebtState,
  reasonCodeRefs: baton.doctrineReasonCodeRefs,
  resolutionClass: baton.resolutionClass,
});
