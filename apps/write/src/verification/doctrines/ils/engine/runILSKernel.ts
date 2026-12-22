import { ILSInputContract } from '../contracts/inputs';
import { runILSAlgorithm } from './runILSAlgorithm';
import { buildDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildCTSBridge } from '../baton/buildCTSBridge';
import { buildILSTracePacket } from '../trace/buildILSTracePacket';

export const runILSKernel = (input: ILSInputContract) => {
  const variables = runILSAlgorithm(input);
  const doctrinePacket = buildDoctrinePacket(variables);
  const ctsBridge = buildCTSBridge(doctrinePacket.baton);
  const adjustmentMultiplier = doctrinePacket.adjustmentMultiplier;
  const variableReadouts = Object.fromEntries(
    Object.entries(variables).map(([key, v]) => [key, {
      subcomponentReadout: v.subcomponentReadout,
      thresholdReadout: v.thresholdReadout,
    }]),
  );
  const tracePacket = buildILSTracePacket(input, variables, doctrinePacket, ctsBridge);
  return { variables, doctrinePacket, ctsBridge, adjustmentMultiplier, variableReadouts, tracePacket };
};
