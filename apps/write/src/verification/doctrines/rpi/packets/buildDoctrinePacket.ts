import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { classifyRPIBand } from '../rollup/classifyRPIBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildRPIBaton } from '../baton/buildRPIBaton';
import type { RpiDoctrineOutput, RpiVariableOutput } from '../contracts/outputs';

export function buildDoctrinePacket(args: { rpiBase: number; rpiFinal: number; variables: Record<string, RpiVariableOutput>; }): RpiDoctrineOutput {
  const doctrineTruthState = computeDoctrineTruth(args.variables);
  const resolutionClass = computeResolutionClass(doctrineTruthState, args.rpiFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(args.variables);
  const band = classifyRPIBand(args.rpiFinal).label;
  const packet: RpiDoctrineOutput = { doctrineId: 'RPI', rpiBase: args.rpiBase, rpiFinal: args.rpiFinal, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables: args.variables, baton: {}, explanation: '', audit: {} };
  packet.baton = buildRPIBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  return packet;
}
