import type { CanonicalizableArray, CanonicalizableObject, CanonicalizableValue } from '../core/serializationTypes';

const isObject = (value: CanonicalizableValue): value is CanonicalizableObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const stableKeyCompare = (a: string, b: string): number => {
  if (a === b) return 0;
  return a < b ? -1 : 1;
};

const sortObject = (obj: CanonicalizableObject): CanonicalizableObject => {
  const sortedEntries = Object.keys(obj)
    .sort(stableKeyCompare)
    .map((key) => [key, stableSortObjectKeys(obj[key])]);
  return Object.fromEntries(sortedEntries);
};

export const stableSortObjectKeys = (value: CanonicalizableValue): CanonicalizableValue => {
  if (Array.isArray(value)) {
    return (value as CanonicalizableArray).map((item) => stableSortObjectKeys(item));
  }

  if (isObject(value)) {
    return sortObject(value);
  }

  return value;
};
