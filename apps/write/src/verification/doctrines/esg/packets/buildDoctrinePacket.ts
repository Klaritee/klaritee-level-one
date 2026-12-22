import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { classifyESGBand } from '../rollup/classifyESGBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildESGBaton } from '../baton/buildESGBaton';
import type { EsgDoctrineOutput, EsgVariableOutput } from '../contracts/outputs';

export function buildDoctrinePacket(args: {
  esgBase: number;
  esgFinal: number;
  variables: Record<string, EsgVariableOutput>;
}): EsgDoctrineOutput {
  const doctrineTruthState = computeDoctrineTruth(args.variables);
  const resolutionClass = computeResolutionClass(doctrineTruthState, args.esgFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(args.variables);
  const band = classifyESGBand(args.esgFinal).label;

  const packet: EsgDoctrineOutput = {
    doctrineId: 'ESG',
    esgBase: args.esgBase,
    esgFinal: args.esgFinal,
    band,
    doctrineTruthState,
    resolutionClass,
    doctrineReasonCodes,
    variables: args.variables,
    baton: {},
    explanation: '',
    audit: {},
  };

  packet.baton = buildESGBaton(packet);
  packet.explanation = doctrineExplanation(packet);

  return packet;
}
