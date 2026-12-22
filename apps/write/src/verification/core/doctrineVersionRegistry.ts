import type { DoctrineId } from './doctrineIds';

export type DoctrineVersionRegistry = Readonly<Record<DoctrineId, string>>;

export const DEFAULT_DOCTRINE_VERSION_REGISTRY: DoctrineVersionRegistry = {
  ILS: 'P0-1.0.0',
  CTS: 'P0-1.0.0',
  RTI: 'P0-1.0.0',
  ESG: 'P0-1.0.0',
  OGC: 'P0-1.0.0',
  RPI: 'P0-1.0.0',
  NTI: 'P0-1.0.0',
  FVR: 'P0-1.0.0',
};
