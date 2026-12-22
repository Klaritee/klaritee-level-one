import { buildFVRTrace } from '../algorithms/advanced/buildFVRTrace';
export function buildAuditPacket(args: { fvr: number; friction: number; value: number; classification: string; }) { return buildFVRTrace(args); }
