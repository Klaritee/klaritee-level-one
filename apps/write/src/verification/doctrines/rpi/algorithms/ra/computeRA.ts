import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { RAInputs } from '../../contracts/inputs';
export function computeRA(inputs: RAInputs): number {
  const presence = weightedSum([{ value: inputs.roleSpecificLanguagePresence, weight: 0.30 },{ value: inputs.actorLevelAddressingPresence, weight: 0.25 },{ value: inputs.decisionParticipantRecognition, weight: 0.25 },{ value: inputs.antiSegmentationSpecificity, weight: 0.20 }]);
  const penalty = weightedSum([{ value: inputs.genericLeadPenalty, weight: 0.45 },{ value: inputs.wrongRoleAssumptionPenalty, weight: 0.55 }]);
  return clamp01(presence * 0.75 + (1 - penalty) * 0.25);
}
