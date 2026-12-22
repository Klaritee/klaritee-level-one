import { CTSBridge, ILSBaton } from '../contracts/baton';

export const buildCTSBridge = (baton: ILSBaton): CTSBridge => ({
  upstreamDoctrineId: 'ILS',
  continuityState: (baton.readerContextAnchorState + baton.carryoverExpectationState) / 2,
  burdenSignal: baton.burdenSignal,
  reasonCodeRefs: baton.doctrineReasonCodeRefs,
  resolutionClass: baton.resolutionClass,
});
