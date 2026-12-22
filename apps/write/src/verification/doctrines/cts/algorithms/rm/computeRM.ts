import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { RMInputs } from '../../contracts/inputs';

export function computeRM(inputs: RMInputs): number {
  const memoryPresence = weightedSum([
    { value: inputs.readerHistoryReferencePresence, weight: 0.25 },
    { value: inputs.sharedContextRecognitionPresence, weight: 0.25 },
    { value: inputs.priorInteractionMemoryPresence, weight: 0.25 },
    { value: inputs.relationshipSpecificAnchorPresence, weight: 0.25 },
  ]);

  const memoryPenalty = weightedSum([
    { value: inputs.relationalAmnesiaPenalty, weight: 0.60 },
    { value: inputs.flatteningPenalty, weight: 0.40 },
  ]);

  return clamp01(memoryPresence * 0.75 + (1 - memoryPenalty) * 0.25);
}
