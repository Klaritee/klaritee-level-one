import { buildRPIBaton } from './buildRPIBaton';
export type RpiToNtiBridge = { roleAccuracyState: number; contextAlignmentState: number; powerRespectState: number; nonPatronizingState: number; targetSuppressionState: number; doctrineReasonCodeRefs: string[]; resolutionClass: string; };
export function buildNTIBridge(baton: ReturnType<typeof buildRPIBaton>): RpiToNtiBridge {
  return { roleAccuracyState: baton.roleAccuracyState, contextAlignmentState: baton.contextAlignmentState, powerRespectState: baton.powerRespectState, nonPatronizingState: baton.nonPatronizingState, targetSuppressionState: baton.targetSuppressionState, doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs, resolutionClass: baton.resolutionClass };
}
