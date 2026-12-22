import { VariableOutput } from '../contracts/outputs';
import { VariablePacket } from '../contracts/packets';

export const buildVariablePacket = (variable: string, output: VariableOutput): VariablePacket => ({
  variable,
  score: output.score,
  evidenceState: output.evidenceState,
  truthState: output.truthState,
  reasons: output.reasons,
  explanation: output.explanation,
  subcomponentReadout: output.subcomponentReadout,
  thresholdReadout: output.thresholdReadout,
});
