import { TruthState } from '../contracts/truthContracts';

export const computeDoctrineTruth = (finalScore:number): TruthState => {
  if (finalScore >= 0.8) return 'BLOCKED';
  if (finalScore <= 0.4) return 'TRUE';
  return 'FALSE';
};
