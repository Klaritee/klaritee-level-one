import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { classifyMTEBand } from '../rollup/classifyMTEBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildMTEBaton } from '../baton/buildMTEBaton';
import type { MteDoctrineOutput, MteVariableOutput } from '../contracts/outputs';

export function buildDoctrinePacket(args: { mteBase: number; mteFinal: number; variables: Record<string, MteVariableOutput>; contributions: MteDoctrineOutput['contributions']; }): MteDoctrineOutput {
  const doctrineTruthState = computeDoctrineTruth(args.variables);
  const resolutionClass = computeResolutionClass(args.mteFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(args.variables, args.mteFinal);
  const band = classifyMTEBand(args.mteFinal).label;
  const packet: MteDoctrineOutput = { doctrineId: 'MTE', mteBase: args.mteBase, mteFinal: args.mteFinal, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables: args.variables, contributions: args.contributions, baton: {}, explanation: '', audit: {} };
  packet.baton = buildMTEBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  return packet;
}
