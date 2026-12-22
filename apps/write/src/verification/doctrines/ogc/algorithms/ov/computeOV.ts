import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { OVInputs } from '../../contracts/inputs';
export function computeOV(inputs: OVInputs): number {
  const outcomePresence = weightedSum([{ value: inputs.readerBenefitStatementPresence, weight: 0.30 },{ value: inputs.resolutionVisibilityPresence, weight: 0.25 },{ value: inputs.gainClarityPresence, weight: 0.20 },{ value: inputs.outcomeSpecificityPresence, weight: 0.25 }]);
  const outcomePenalty = weightedSum([{ value: inputs.vagueOutcomePenalty, weight: 0.55 },{ value: inputs.detachedOutcomePenalty, weight: 0.45 }]);
  return clamp01(outcomePresence * 0.75 + (1 - outcomePenalty) * 0.25);
}
