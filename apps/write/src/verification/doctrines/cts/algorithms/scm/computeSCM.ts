import type { SCMInputs } from '../../contracts/inputs';

export function computeSCM(inputs: SCMInputs) {
  return {
    opening: inputs.opening,
    bridge: inputs.bridge,
    memory: inputs.memory,
    decision: inputs.decision,
    close: inputs.close,
  };
}
