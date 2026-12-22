import type { DoctrineCode } from '../enums/doctrineCode.js';
import type { DocumentZone } from '../enums/documentZone.js';
import type { FunctionalZone } from '../enums/functionalZone.js';

export type Range = {
  start: number;
  end: number;
};

export type UUID = string;

export type NumericBand =
  | 'very_low'
  | 'low'
  | 'moderate'
  | 'high'
  | 'very_high';

export type StructuralLocation = {
  sentenceId?: string;
  paragraphId?: string;
  documentZone?: DocumentZone;
  functionalZone?: FunctionalZone;
  sentenceIndex?: number;
  paragraphIndex?: number;
};

export type FormulaDescriptor = {
  doctrine: DoctrineCode;
  version: string;
  expression: string;
  variables: string[];
  interpretation?: string;
};

export type WeightedTerm = {
  variable: string;
  weight: number;
};
