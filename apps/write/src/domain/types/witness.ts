import type { EvidenceState } from '../enums/evidenceState.js';
import type { EventClass } from '../enums/eventClass.js';
import type { DoctrineCode } from '../enums/doctrineCode.js';
import type { Range, StructuralLocation } from './core.js';

export type WitnessAnchor = Range & StructuralLocation & {
  exactText?: string;
  normalizedText?: string;
};

export type WitnessEvent = {
  id: string;
  doctrine?: DoctrineCode;
  eventClass: EventClass;
  variableFamily?: string;
  anchor: WitnessAnchor;
  strength: number;
  ruleId: string;
  sourceType: 'lexical' | 'structural' | 'sequence' | 'ratio' | 'absence' | 'derived';
  metadata?: Record<string, string | number | boolean>;
};

export type QualifiedWitness = {
  id: string;
  doctrine: DoctrineCode;
  variable: string;
  eventClass: EventClass;
  evidenceState: EvidenceState;
  witnessEvents: WitnessEvent[];
  implication: string;
  confidence: number;
  qualificationNotes: string[];
};

export type WitnessChain = {
  doctrine: DoctrineCode;
  variable: string;
  expectationId: string;
  witnessIds: string[];
  evidenceState: EvidenceState;
  implication: string;
};
