import { RTI_THRESHOLDS } from '../core/constants';

export const computeRTIResolutionClass = (rtiFinal: number): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' => {
  const severity = 1 - rtiFinal;
  if (severity >= RTI_THRESHOLDS.resolutionClass.critical) return 'CRITICAL';
  if (severity >= RTI_THRESHOLDS.resolutionClass.high) return 'HIGH';
  if (severity >= RTI_THRESHOLDS.resolutionClass.medium) return 'MEDIUM';
  return 'LOW';
};
