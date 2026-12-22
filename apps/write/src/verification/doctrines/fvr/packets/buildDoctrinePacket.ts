import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { classifyFVRBand } from '../rollup/classifyFVRBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildFVRBaton } from '../baton/buildFVRBaton';
import type { FvrDoctrineOutput, FvrVariableOutput } from '../contracts/outputs';

export function buildDoctrinePacket(args: { friction: number; value: number; fvr: number; variables: Record<string, FvrVariableOutput>; }): FvrDoctrineOutput {
  const doctrineTruthState = computeDoctrineTruth(args.variables);
  const resolutionClass = computeResolutionClass(args.fvr);
  const doctrineReasonCodes = buildDoctrineReasonCodes(args.variables, args.fvr);
  const band = classifyFVRBand(args.fvr).label;
  const packet: FvrDoctrineOutput = { doctrineId: 'FVR', friction: args.friction, value: args.value, fvr: args.fvr, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables: args.variables, baton: {}, explanation: '', audit: {} };
  packet.baton = buildFVRBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  return packet;
}
