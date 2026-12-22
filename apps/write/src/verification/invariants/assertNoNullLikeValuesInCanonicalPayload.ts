import type { CanonicalizableValue } from '../core/serializationTypes';

const forbiddenStringLiterals = new Set(['undefined', 'unknown', 'maybe', 'neutral-default', 'silent success', 'unset']);

const walk = (value: CanonicalizableValue, path: string): void => {
  if (value === null) {
    throw new Error(`Canonical payload contains null-like value at ${path || '<root>'}`);
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => walk(item, `${path}[${index}]`));
    return;
  }

  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, nested]) => walk(nested, path ? `${path}.${key}` : key));
    return;
  }

  if (typeof value === 'string' && forbiddenStringLiterals.has(value.toLowerCase())) {
    throw new Error(`Canonical payload contains forbidden string literal at ${path}: ${value}`);
  }
};

export const assertNoNullLikeValuesInCanonicalPayload = (value: CanonicalizableValue): void => {
  walk(value, '');
};
