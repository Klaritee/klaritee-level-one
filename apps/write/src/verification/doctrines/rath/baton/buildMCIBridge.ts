import { buildRATHBaton } from './buildRATHBaton';
export function buildMCIBridge(baton: ReturnType<typeof buildRATHBaton>) { return { activationState: baton.thresholdState, gateIntegrityState: baton.gateIntegrityState, doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs, resolutionClass: baton.resolutionClass }; }
