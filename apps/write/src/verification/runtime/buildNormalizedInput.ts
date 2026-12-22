import type { CanonicalizableValue } from '../core/serializationTypes';
import { canonicalSerialize } from './canonicalSerialize';

export const buildNormalizedInput = (input: CanonicalizableValue): string =>
  canonicalSerialize(input, {
    normalizeWhitespace: true,
    normalizeLineEndings: true,
    normalizeUnicode: true,
    preserveOrderedArrayPaths: [],
    sortAsSetArrayPaths: [],
  });
