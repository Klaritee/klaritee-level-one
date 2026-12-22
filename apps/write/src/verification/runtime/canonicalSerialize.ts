import {
  type CanonicalizableObject,
  type CanonicalizableValue,
  type CanonicalSerializationOptions,
} from '../core/serializationTypes';
import { assertCanonicalSerializable } from './assertCanonicalSerializable';
import { normalizeArraysForCanonicalForm } from './normalizeArraysForCanonicalForm';
import { normalizeLineEndings } from './normalizeLineEndings';
import { normalizeUnicode } from './normalizeUnicode';
import { normalizeWhitespace } from './normalizeWhitespace';
import { stableSortObjectKeys } from './stableSortObjectKeys';

const DEFAULT_OPTIONS: CanonicalSerializationOptions = {
  normalizeWhitespace: true,
  normalizeLineEndings: true,
  normalizeUnicode: true,
  preserveOrderedArrayPaths: [],
  sortAsSetArrayPaths: [],
};

const normalizeStringByPolicy = (value: string, options: CanonicalSerializationOptions): string => {
  let current = value;
  if (options.normalizeLineEndings) {
    current = normalizeLineEndings(current);
  }
  if (options.normalizeUnicode) {
    current = normalizeUnicode(current);
  }
  if (options.normalizeWhitespace) {
    current = normalizeWhitespace(current);
  }
  return current;
};

const normalizeScalars = (value: CanonicalizableValue, options: CanonicalSerializationOptions): CanonicalizableValue => {
  if (typeof value === 'string') {
    return normalizeStringByPolicy(value, options);
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeScalars(item, options));
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as CanonicalizableObject).map(([key, nested]) => [key, normalizeScalars(nested, options)]),
    );
  }

  return value;
};

export const canonicalSerialize = (
  payload: CanonicalizableValue,
  options: Partial<CanonicalSerializationOptions> = {},
): string => {
  const mergedOptions = { ...DEFAULT_OPTIONS, ...options };
  assertCanonicalSerializable(payload);

  const normalizedScalars = normalizeScalars(payload, mergedOptions);
  const arrayNormalized = normalizeArraysForCanonicalForm(
    normalizedScalars,
    mergedOptions.preserveOrderedArrayPaths ?? [],
    mergedOptions.sortAsSetArrayPaths ?? [],
  );
  const sorted = stableSortObjectKeys(arrayNormalized);
  return JSON.stringify(sorted);
};
