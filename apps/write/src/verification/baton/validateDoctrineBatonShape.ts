import type { DoctrineBaton } from '../core/doctrineBatonTypes';
import { isDoctrineId } from '../core/doctrineIds';
import { isLegalResolutionClass } from '../core/truthResolutionClasses';

export const validateDoctrineBatonShape = (baton: DoctrineBaton): void => {
  if (!isDoctrineId(baton.doctrineId)) {
    throw new Error('Doctrine baton invalid: illegal doctrineId');
  }
  if (!isLegalResolutionClass(baton.resolutionClass)) {
    throw new Error('Doctrine baton invalid: illegal resolutionClass');
  }
  if (!baton.backwardTraceKeys.length) {
    throw new Error('Doctrine baton invalid: missing backwardTraceKeys');
  }
  if (!baton.witnessDigest || !baton.reasoningDigest) {
    throw new Error('Doctrine baton invalid: missing digest references');
  }
};
