import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { classifyNTIBand } from '../rollup/classifyNTIBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildNTIBaton } from '../baton/buildNTIBaton';
import type { NtiDoctrineOutput, NtiVariableOutput } from '../contracts/outputs';

export function buildDoctrinePacket(args: { ntiBase: number; ntiFinal: number; variables: Record<string, NtiVariableOutput>; }): NtiDoctrineOutput {
  const doctrineTruthState = computeDoctrineTruth(args.variables);
  const resolutionClass = computeResolutionClass(doctrineTruthState, args.ntiFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(args.variables);
  const band = classifyNTIBand(args.ntiFinal).label;
  const packet: NtiDoctrineOutput = { doctrineId: 'NTI', ntiBase: args.ntiBase, ntiFinal: args.ntiFinal, band, doctrineTruthState, resolutionClass, doctrineReasonCodes, variables: args.variables, baton: {}, explanation: '', audit: {} };
  packet.baton = buildNTIBaton(packet);
  packet.explanation = doctrineExplanation(packet);
  return packet;
}
