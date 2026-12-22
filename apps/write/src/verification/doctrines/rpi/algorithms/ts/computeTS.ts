import { weightedSum } from '../../math/weightedSum';
import { clamp01 } from '../../math/clamp01';
import type { TSInputs } from '../../contracts/inputs';
export function computeTS(inputs: TSInputs): number {
  const presence = weightedSum([{ value: inputs.antiTargetLanguagePresence, weight: 0.25 },{ value: inputs.actorTreatmentPresence, weight: 0.25 },{ value: inputs.nonFunnelFramingPresence, weight: 0.25 },{ value: inputs.nonProspectAddressingPresence, weight: 0.25 }]);
  const penalty = weightedSum([{ value: inputs.targetLanguagePenalty, weight: 0.55 },{ value: inputs.segmentLikeTreatmentPenalty, weight: 0.45 }]);
  return clamp01(presence * 0.75 + (1 - penalty) * 0.25);
}
