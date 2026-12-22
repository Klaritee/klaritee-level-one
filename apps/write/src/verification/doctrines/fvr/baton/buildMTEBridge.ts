import { buildFVRBaton } from './buildFVRBaton';
export type FvrToMteBridge = { frictionState: number; valueState: number; ratioState: number; doctrineReasonCodeRefs: string[]; resolutionClass: string; };
export function buildMTEBridge(baton: ReturnType<typeof buildFVRBaton>): FvrToMteBridge {
  return { frictionState: baton.frictionState, valueState: baton.valueState, ratioState: baton.ratioState, doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs, resolutionClass: baton.resolutionClass };
}
