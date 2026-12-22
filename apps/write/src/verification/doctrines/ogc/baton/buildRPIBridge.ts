import { buildOGCBaton } from './buildOGCBaton';
export type OgcToRPIBridge = { outcomeVisibilityState: number; timingRelevanceState: number; decisionEaseState: number; consequenceState: number; pathSimplicityState: number; actionMomentumState: number; doctrineReasonCodeRefs: string[]; resolutionClass: string; };
export function buildRPIBridge(baton: ReturnType<typeof buildOGCBaton>): OgcToRPIBridge {
  return { outcomeVisibilityState: baton.outcomeVisibilityState, timingRelevanceState: baton.timingRelevanceState, decisionEaseState: baton.decisionEaseState, consequenceState: baton.consequenceState, pathSimplicityState: baton.pathSimplicityState, actionMomentumState: baton.actionMomentumState, doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs, resolutionClass: baton.resolutionClass };
}
