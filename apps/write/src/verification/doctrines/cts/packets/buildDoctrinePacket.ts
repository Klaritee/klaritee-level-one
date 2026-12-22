import { computeDoctrineTruth } from '../rollup/computeDoctrineTruth';
import { computeResolutionClass } from '../rollup/computeResolutionClass';
import { buildDoctrineReasonCodes } from '../rollup/buildDoctrineReasonCodes';
import { classifyCTSBand } from '../rollup/classifyCTSBand';
import { doctrineExplanation } from '../explain/doctrineExplanation';
import { buildCTSBaton } from '../baton/buildCTSBaton';
import type { CtsDoctrineOutput, CtsVariableOutput } from '../contracts/outputs';

export function buildDoctrinePacket(args: {
  ctsBase: number;
  ctsFinal: number;
  variables: Record<string, CtsVariableOutput>;
}): CtsDoctrineOutput {
  const doctrineTruthState = computeDoctrineTruth(args.variables);
  const resolutionClass = computeResolutionClass(doctrineTruthState, args.ctsFinal);
  const doctrineReasonCodes = buildDoctrineReasonCodes(args.variables);
  const band = classifyCTSBand(args.ctsFinal).label;

  const packet: CtsDoctrineOutput = {
    doctrineId: 'CTS',
    ctsBase: args.ctsBase,
    ctsFinal: args.ctsFinal,
    band,
    doctrineTruthState,
    resolutionClass,
    doctrineReasonCodes,
    variables: args.variables,
    baton: {},
    explanation: '',
  };

  packet.baton = buildCTSBaton(packet);
  packet.explanation = doctrineExplanation(packet);

  return packet;
}
