import { TruthState } from '../contracts/truthContracts';
import { RTI_THRESHOLDS } from '../core/constants';

/**
 * RTI doctrine-level truth collapse.
 * RTI is positive-facing at the doctrine level (higher = more reciprocal = healthier).
 * Low RTIFinal → BLOCKED. High RTIFinal → TRUE.
 */
export const computeRTIDoctrineTruth = (rtiFinal: number): TruthState => {
  if (rtiFinal <= (1 - RTI_THRESHOLDS.truth.blockedMin)) return 'BLOCKED';
  if (rtiFinal >= (1 - RTI_THRESHOLDS.truth.trueMax)) return 'TRUE';
  return 'FALSE';
};
