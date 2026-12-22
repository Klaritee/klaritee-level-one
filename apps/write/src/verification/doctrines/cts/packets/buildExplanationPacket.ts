import { doctrineExplanation } from '../explain/doctrineExplanation';
import { improvementGuidance } from '../explain/improvementGuidance';
import type { CtsDoctrineOutput } from '../contracts/outputs';

export function buildExplanationPacket(output: CtsDoctrineOutput) {
  return {
    explanation: doctrineExplanation(output),
    guidance: improvementGuidance(output),
  };
}
