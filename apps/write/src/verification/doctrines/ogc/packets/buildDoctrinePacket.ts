import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { classifyOGCBand } from '../rollup/classifyOGCBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildOGCBaton } from '../baton/buildOGCBaton';
import type { OgcDoctrineOutput, OgcVariableOutput } from '../contracts/outputs';

export function buildDoctrinePacket(args: { ogcBase: number; ogcFinal: number; variables: Record<string, OgcVariableOutput>; }): OgcDoctrineOutput {
  const doctrineTruthState = computeDoctrineTruth(args.variables);
  const resolutionClass = computeResolutionClass(doctrineTruthState, args.ogcFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(args.variables);
  const band = classifyOGCBand(args.ogcFinal).label;
  const packet: OgcDoctrineOutput = { doctrineId: 'OGC', ogcBase: args.ogcBase, ogcFinal: args.ogcFinal, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables: args.variables, baton: {}, explanation: '', audit: {} };
  packet.baton = buildOGCBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  return packet;
}
