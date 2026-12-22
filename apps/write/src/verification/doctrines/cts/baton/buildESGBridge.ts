import { buildCTSBaton } from './buildCTSBaton';

export type CtsToESGBridge = {
  continuityIntegrityState: number;
  relationalMemoryState: number;
  decisionCarryoverState: number;
  temporalContinuityState: number;
  progressionState: number;
  doctrineReasonCodeRefs: string[];
  resolutionClass: string;
};

export function buildESGBridge(baton: ReturnType<typeof buildCTSBaton>): CtsToESGBridge {
  return {
    continuityIntegrityState: baton.continuityIntegrityState,
    relationalMemoryState: baton.relationalMemoryState,
    decisionCarryoverState: baton.decisionCarryoverState,
    temporalContinuityState: baton.temporalContinuityState,
    progressionState: baton.progressionState,
    doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs,
    resolutionClass: baton.resolutionClass,
  };
}
