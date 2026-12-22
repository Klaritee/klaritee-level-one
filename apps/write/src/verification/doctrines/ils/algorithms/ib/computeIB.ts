import { IBInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeIB } from './normalizeIB';
import { classifyIBEvidence } from './classifyIBEvidence';
import { resolveIBTruth } from './resolveIBTruth';
import { explainIB } from './explainIB';
import { buildThresholdReadout } from '../shared';

export const computeIB = (i: IBInputs): VariableOutput => {
  const base = (i.rgScore + i.coScore + i.aaScore + i.vtfScore + i.toScore) / 5;
  const supporting = (i.sdScore + i.gcScore + i.crScore) / 3;
  const escalators = (i.earlyZoneFailureConcentration + i.contradictionDensity + i.missingTranslationBurden + i.missingContextBurden + i.structuralGhostIntensity + i.categorySpecificityFraudIntensity + i.unresolvedActionBurden) / 7;
  const score = normalizeIB(base * 0.55 + supporting * 0.15 + escalators * 0.3);
  const evidenceState = classifyIBEvidence(score);
  const truthState = resolveIBTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.INTERPRETIVE_BURDEN_ELEVATED] : [];
  if (score >= 0.85) reasons.push(ILS_REASON_CODES.INTERPRETIVE_BURDEN_SEVERE);
  if (i.categorySpecificityFraudIntensity > 0.6) reasons.push(ILS_REASON_CODES.CATEGORY_SPECIFICITY_FRAUD);
  const subcomponentReadout: Record<string, number> = {
    rgScore: i.rgScore,
    coScore: i.coScore,
    aaScore: i.aaScore,
    vtfScore: i.vtfScore,
    toScore: i.toScore,
    sdScore: i.sdScore,
    gcScore: i.gcScore,
    crScore: i.crScore,
    earlyZoneFailureConcentration: i.earlyZoneFailureConcentration,
    contradictionDensity: i.contradictionDensity,
    missingTranslationBurden: i.missingTranslationBurden,
    missingContextBurden: i.missingContextBurden,
    structuralGhostIntensity: i.structuralGhostIntensity,
    categorySpecificityFraudIntensity: i.categorySpecificityFraudIntensity,
    unresolvedActionBurden: i.unresolvedActionBurden,
  };
  const intermediates: Record<string, number> = { base, supporting, escalators, preNormalize: base * 0.55 + supporting * 0.15 + escalators * 0.3 };
  return { score, evidenceState, truthState, reasons, explanation: explainIB(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
