import { ILS_CANONICAL_POSITION } from './canonicalPosition';
import { ILS_DOCTRINE_ID, ILS_DOCTRINE_VERSION } from './constants';

export const ILS_DOCTRINE_DEFINITION = {
  doctrineId: ILS_DOCTRINE_ID,
  version: ILS_DOCTRINE_VERSION,
  definition: 'ILS quantifies interpretive burden a reader must absorb to recover intent.',
  purpose: 'Prevent non-claimable communication by exposing burden drivers deterministically.',
  canonicalPosition: ILS_CANONICAL_POSITION,
} as const;
