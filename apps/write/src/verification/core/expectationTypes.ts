import type { DoctrineId } from './doctrineIds';
import type { EvidenceFamily } from './evidenceFamilies';

export type DoctrineExpectation = {
  expectationId: string;
  doctrineId: DoctrineId;
  variableId: string;
  variableLabel: string;
  expectedEvidenceFamilies: EvidenceFamily[];
  expectedZones: string[];
  expectationLawBasis: string;
};
