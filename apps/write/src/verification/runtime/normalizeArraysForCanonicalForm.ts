import type { CanonicalizableArray, CanonicalizableObject, CanonicalizableValue } from '../core/serializationTypes';

const pathMatcher = (path: string, candidates: string[]): boolean => candidates.includes(path);

const scalarKey = (value: CanonicalizableValue): string => {
  if (value === null) return 'null';
  if (typeof value === 'string') return `s:${value}`;
  if (typeof value === 'number') return `n:${value}`;
  if (typeof value === 'boolean') return `b:${value ? '1' : '0'}`;

  if (Array.isArray(value)) {
    return `a:[${value.map((entry) => scalarKey(entry)).join('|')}]`;
  }

  const obj = value as CanonicalizableObject;
  const keys = Object.keys(obj).sort((a, b) => a.localeCompare(b));
  return `o:{${keys.map((key) => `${key}:${scalarKey(obj[key])}`).join('|')}}`;
};

const lexicalSort = (arr: CanonicalizableArray): CanonicalizableArray =>
  [...arr].sort((a, b) => scalarKey(a).localeCompare(scalarKey(b)));

const normalizeNode = (
  value: CanonicalizableValue,
  path: string,
  orderedArrayPaths: string[],
  setArrayPaths: string[],
): CanonicalizableValue => {
  if (Array.isArray(value)) {
    const normalizedItems = value.map((item, idx) =>
      normalizeNode(item, `${path}[${idx}]`, orderedArrayPaths, setArrayPaths),
    );

    if (pathMatcher(path, orderedArrayPaths)) {
      return normalizedItems;
    }

    if (pathMatcher(path, setArrayPaths)) {
      return lexicalSort(normalizedItems);
    }

    return normalizedItems;
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as CanonicalizableObject).map(([key, nested]) => [
      key,
      normalizeNode(nested, path ? `${path}.${key}` : key, orderedArrayPaths, setArrayPaths),
    ]);
    return Object.fromEntries(entries);
  }

  return value;
};

export const normalizeArraysForCanonicalForm = (
  value: CanonicalizableValue,
  orderedArrayPaths: string[],
  setArrayPaths: string[],
): CanonicalizableValue => normalizeNode(value, '', orderedArrayPaths, setArrayPaths);
