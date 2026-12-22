import type { CanonicalizableValue } from '../core/serializationTypes';

const assertNoUndefined = (value: CanonicalizableValue, path: string): void => {
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index += 1) {
      if (!(index in value)) {
        throw new Error(`Canonical serialization violation: sparse array hole at ${path}[${index}]`);
      }
      const item = value[index];
      if (item === undefined) {
        throw new Error(`Canonical serialization violation: undefined array entry at ${path}[${index}]`);
      }
      assertNoUndefined(item, `${path}[${index}]`);
    }
    return;
  }

  if (value !== null && typeof value === 'object') {
    Object.entries(value).forEach(([key, nested]) => {
      if (nested === undefined) {
        throw new Error(`Canonical serialization violation: undefined at ${path ? `${path}.` : ''}${key}`);
      }
      assertNoUndefined(nested, path ? `${path}.${key}` : key);
    });
  }
};

export const assertCanonicalSerializable = (value: CanonicalizableValue): void => {
  assertNoUndefined(value, '$');
};
