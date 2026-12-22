import type { CanonicalizableValue } from '../core/serializationTypes';
import { canonicalSerialize } from './canonicalSerialize';

export const buildCanonicalInput = (input: CanonicalizableValue): string => canonicalSerialize(input);
