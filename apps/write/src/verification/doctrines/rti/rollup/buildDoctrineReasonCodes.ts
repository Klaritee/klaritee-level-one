import { RTIReasonCode, RTI_REASON_CODES } from '../core/reasonCodes';
import { RTIAlgorithmOutput } from '../contracts/outputs';

export const buildRTIDoctrineReasonCodes = (output: RTIAlgorithmOutput, rtiFinal: number): RTIReasonCode[] => {
  const reasons = new Set<RTIReasonCode>();

  // Collect variable-level reasons
  for (const value of Object.values(output)) {
    for (const reason of value.reasons) reasons.add(reason);
  }

  // Doctrine-level escalations
  if (rtiFinal <= 0.20) reasons.add(RTI_REASON_CODES.EXTRACTIVE_EXCHANGE);
  if (rtiFinal <= 0.10 && output.ep.score >= 0.70 && output.ad.score >= 0.60) {
    reasons.add(RTI_REASON_CODES.NON_CLAIMABLE);
  }
  if (output.ap.score < 0.15 && output.ep.score >= 0.70) {
    reasons.add(RTI_REASON_CODES.COERCION_DETECTED);
  }
  if (output.vba.score < 0.10 && output.rr.score < 0.10 && output.ar.score < 0.10) {
    reasons.add(RTI_REASON_CODES.INSUFFICIENT_SCOPE);
  }

  if (output.vba.score <= 0.30 && output.ad.score >= 0.30) reasons.add(RTI_REASON_CODES.ASK_PRECEDES_VALUE);
  if (output.vba.score <= 0.25) reasons.add(RTI_REASON_CODES.ASK_NOT_EARNED);
  if (output.ep.score >= 0.55) reasons.add(RTI_REASON_CODES.HIGH_EFFORT_ASK);
  if (output.ep.score >= 0.50 && output.vba.score <= 0.30) reasons.add(RTI_REASON_CODES.HIGH_EXTRACTION_PRESSURE);
  if (output.ad.score >= 0.50 && output.vba.score <= 0.40) reasons.add(RTI_REASON_CODES.ASK_TO_SUPPORT_RATIO_FAILURE);
  if (output.rr.score <= 0.15) reasons.add(RTI_REASON_CODES.RECOGNITION_PERFORMED_NOT_WITNESSED);
  if (output.rr.score <= 0.15 && output.pv.score >= 0.30) reasons.add(RTI_REASON_CODES.CATEGORY_NOT_READER_RECOGNITION);
  if (output.ap.score <= 0.25) reasons.add(RTI_REASON_CODES.READER_TREATED_AS_LEARNER_NOT_ACTOR);
  if (output.ap.score <= 0.20 && output.ep.score >= 0.40) reasons.add(RTI_REASON_CODES.AGENCY_REMOVED_BY_RELATIONAL_PRESSURE);
  if (output.vba.score >= 0.30 && output.ep.score >= 0.40 && output.rr.score <= 0.25) reasons.add(RTI_REASON_CODES.EXTRACTION_AFTER_EMPATHY);
  if (output.ap.score >= 0.10 && output.ap.score <= 0.25 && output.lfm.score >= 0.30) reasons.add(RTI_REASON_CODES.OPTIONALITY_THEATER);
  if (output.ar.score <= 0.25 && output.ad.score >= 0.30) reasons.add(RTI_REASON_CODES.SEQUENCE_DID_NOT_EARN_ASK);
  if (output.ar.score <= 0.25) reasons.add(RTI_REASON_CODES.ASK_ORPHANED_AFTER_CLOSE);
  if (output.ad.score >= 0.60) reasons.add(RTI_REASON_CODES.MULTI_ASK_PENALTY);
  if (output.pv.score <= 0.10 && output.vba.score <= 0.20) reasons.add(RTI_REASON_CODES.NO_ACTUAL_VALUE_DELIVERED);
  if (output.pv.score <= 0.15 && output.of.score <= 0.30) reasons.add(RTI_REASON_CODES.PERCEIVED_VALUE_BORROWED_NOT_EARNED);
  if (output.lfm.score >= 0.30 && output.ad.score <= 0.20 && output.ep.score >= 0.20) reasons.add(RTI_REASON_CODES.LATENT_ASK);
  return [...reasons];
};
