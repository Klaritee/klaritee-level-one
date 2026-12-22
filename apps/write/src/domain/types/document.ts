import type { Range } from './core.js';
import type { DocumentZone } from '../enums/documentZone.js';
import type { FunctionalZone } from '../enums/functionalZone.js';

export type WitnessToken = Range & {
  id: string;
  sentenceId: string;
  text: string;
  normalized: string;
  index: number;
};

export type WitnessSentence = Range & {
  id: string;
  paragraphId: string;
  index: number;
  paragraphIndex: number;
  text: string;
  normalizedText: string;
  wordCount: number;
  tokenIds: string[];
  documentZone?: DocumentZone;
  functionalZone?: FunctionalZone;
};

export type WitnessParagraph = Range & {
  id: string;
  index: number;
  text: string;
  normalizedText: string;
  sentenceIds: string[];
  documentZone?: DocumentZone;
};

export type DocumentWitness = {
  rawText: string;
  normalizedText: string;
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  paragraphs: WitnessParagraph[];
  sentences: WitnessSentence[];
  tokens: WitnessToken[];
};
