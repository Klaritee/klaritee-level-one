// Context Carryover: higher score = stronger continuity.

import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { CCInputs } from '../../contracts/inputs';

export function computeCC(inputs: CCInputs): number {
  const carryoverPresence = weightedSum([
    { value: inputs.priorEventCarryoverPresence, weight: 0.28 },
    { value: inputs.contextualBridgePresence, weight: 0.24 },
    { value: inputs.knownStateReferencePresence, weight: 0.24 },
    { value: inputs.continuityCompressionQuality, weight: 0.24 },
  ]);

  const continuityPenalty = weightedSum([
    { value: inputs.stateDropPenalty, weight: 0.50 },
    { value: inputs.contextGapPenalty, weight: 0.50 },
  ]);

  return clamp01(carryoverPresence * 0.70 + (1 - continuityPenalty) * 0.30);
}
