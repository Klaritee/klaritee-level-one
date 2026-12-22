import { GCInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeGC } from './normalizeGC';
import { classifyGCEvidence } from './classifyGCEvidence';
import { resolveGCTruth } from './resolveGCTruth';
import { explainGC } from './explainGC';
import { buildThresholdReadout } from '../shared';

export const computeGC = (i: GCInputs): VariableOutput => {
  const abstractions = (i.templatePhraseDensity + i.reusableLanguageDensity + i.roleAbstractionDensity + i.stageAbstractionDensity + i.industryAbstractionDensity) / 5;
  const penalties = (i.genericOpenerPenalty + i.genericClosePenalty + i.bodyGenericityDilution) / 3;
  const score = normalizeGC(abstractions * 0.6 + penalties * 0.4);
  const evidenceState = classifyGCEvidence(score);
  const truthState = resolveGCTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.GENERIC_LANGUAGE] : [];
  if (i.roleAbstractionDensity > 0.7 && i.industryAbstractionDensity > 0.7) reasons.push(ILS_REASON_CODES.CATEGORY_SPECIFICITY_FRAUD);
  const subcomponentReadout: Record<string, number> = {
    templatePhraseDensity: i.templatePhraseDensity,
    reusableLanguageDensity: i.reusableLanguageDensity,
    roleAbstractionDensity: i.roleAbstractionDensity,
    stageAbstractionDensity: i.stageAbstractionDensity,
    industryAbstractionDensity: i.industryAbstractionDensity,
    genericOpenerPenalty: i.genericOpenerPenalty,
    genericClosePenalty: i.genericClosePenalty,
    bodyGenericityDilution: i.bodyGenericityDilution,
  };
  const intermediates: Record<string, number> = { abstractions, penalties, preNormalize: abstractions * 0.6 + penalties * 0.4 };
  return { score, evidenceState, truthState, reasons, explanation: explainGC(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
