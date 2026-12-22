import { RTIInputContract } from '../contracts/inputs';
import { runRTIAlgorithm } from './runRTIAlgorithm';
import { buildRTIDoctrinePacket } from '../packets/buildDoctrinePacket';
import { buildCTSBridge } from '../baton/buildCTSBridge';
import { buildRTITracePacket } from '../trace/buildRTITracePacket';

export const runRTIKernel = (input: RTIInputContract) => {
  const variables = runRTIAlgorithm(input);
  const doctrinePacket = buildRTIDoctrinePacket(variables);
  const ctsBridge = buildCTSBridge(doctrinePacket.baton);
  const variableReadouts = Object.fromEntries(
    Object.entries(variables).map(([key, v]) => [key, {
      subcomponentReadout: v.subcomponentReadout,
      thresholdReadout: v.thresholdReadout,
    }]),
  );
  const tracePacket = buildRTITracePacket(input, variables, doctrinePacket, ctsBridge);
  return { variables, doctrinePacket, ctsBridge, variableReadouts, tracePacket };
};
