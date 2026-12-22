import type { CanonicalSchemaVersion } from './canonicalSchemaVersion';

export type CanonicalizablePrimitive = string | number | boolean | null;

export type CanonicalizableValue =
  | CanonicalizablePrimitive
  | CanonicalizableObject
  | CanonicalizableArray;

export type CanonicalizableObject = {
  [key: string]: CanonicalizableValue;
};

export type CanonicalizableArray = CanonicalizableValue[];

export type CanonicalSerializationOptions = {
  normalizeWhitespace: boolean;
  normalizeLineEndings: boolean;
  normalizeUnicode: boolean;
  preserveOrderedArrayPaths?: string[];
  sortAsSetArrayPaths?: string[];
};

export type NormalizationResult = {
  schemaVersion: CanonicalSchemaVersion;
  normalized: CanonicalizableValue;
  changed: boolean;
  notes: string[];
};

export type CanonicalSerializationPayload = {
  schemaVersion: CanonicalSchemaVersion;
  serialized: string;
  options: CanonicalSerializationOptions;
};
