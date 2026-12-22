import { ILS_THRESHOLDS } from '../contracts/thresholds';

export const computeResolutionClass = (finalScore:number): 'GREEN'|'AMBER'|'RED' => {
  if (finalScore > ILS_THRESHOLDS.resolutionClass.redMin) return 'RED';
  if (finalScore > ILS_THRESHOLDS.resolutionClass.amberMin) return 'AMBER';
  return 'GREEN';
};
