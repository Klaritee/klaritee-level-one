import { buildMFDXBaton } from './buildMFDXBaton';
export function buildRATHBridge(baton: ReturnType<typeof buildMFDXBaton>) { return { netTransferState: baton.differentialState, intentDensityState: baton.intentDensityState, meaningFrictionState: baton.meaningFrictionState, doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs, resolutionClass: baton.resolutionClass }; }
