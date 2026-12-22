import { buildNTIBaton } from './buildNTIBaton';
export type NtiToFvrBridge = { tensionPresenceState: number; tensionRelevanceState: number; tensionMomentumState: number; tensionDirectionState: number; resolutionStructureState: number; doctrineReasonCodeRefs: string[]; resolutionClass: string; };
export function buildFVRBridge(baton: ReturnType<typeof buildNTIBaton>): NtiToFvrBridge {
  return { tensionPresenceState: baton.tensionPresenceState, tensionRelevanceState: baton.tensionRelevanceState, tensionMomentumState: baton.tensionMomentumState, tensionDirectionState: baton.tensionDirectionState, resolutionStructureState: baton.resolutionStructureState, doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs, resolutionClass: baton.resolutionClass };
}
