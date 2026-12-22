import type { BatonTrace } from '../contracts/traceContracts';
import type { ILSBaton, CTSBridge } from '../contracts/baton';

export function buildBatonTrace(
  baton: ILSBaton,
  ctsBridge: CTSBridge,
): BatonTrace {
  return {
    batonFields: {
      contextResetState: {
        derivedFrom: 'output.cr.score',
        value: baton.contextResetState,
      },
      timingObscurityState: {
        derivedFrom: 'output.to.score',
        value: baton.timingObscurityState,
      },
      readerContextAnchorState: {
        derivedFrom: '1 - output.rg.score',
        value: baton.readerContextAnchorState,
      },
      carryoverExpectationState: {
        derivedFrom: '1 - output.co.score',
        value: baton.carryoverExpectationState,
      },
      burdenSignal: {
        derivedFrom: 'output.ib.score',
        value: baton.burdenSignal,
      },
    },
    backwardTraceRefs: {
      qualifiedAbsenceRefs: [...baton.qualifiedAbsenceRefs],
      contradictionRefs: [...baton.contradictionRefs],
      source: 'buildBackwardTraceRefs',
    },
    ctsBridge: {
      continuityState: {
        formula: '(readerContextAnchorState + carryoverExpectationState) / 2',
        value: ctsBridge.continuityState,
      },
      burdenSignal: ctsBridge.burdenSignal,
      reasonCodeRefs: [...ctsBridge.reasonCodeRefs],
      resolutionClass: ctsBridge.resolutionClass,
      source: 'buildCTSBridge',
    },
  };
}
