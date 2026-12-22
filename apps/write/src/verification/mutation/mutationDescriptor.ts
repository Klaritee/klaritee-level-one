import type { MutationExpectedEffect, MutationFamily, MutationType } from './mutationTypes.js';

export type MutationDescriptor = {
  mutationId: string;
  mutationType: MutationType;
  family: MutationFamily;
  label: string;
  description: string;
  targetPattern?: string;
  replacementText?: string;
  prependText?: string;
  appendText?: string;
  expectedEffects: MutationExpectedEffect[];
  notes?: string[];
};

export type MutationApplicationResult = {
  mutationId: string;
  mutationType: MutationType;
  applied: boolean;
  originalText: string;
  mutatedText: string;
  notes: string[];
};
