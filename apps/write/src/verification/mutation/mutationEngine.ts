import { MUTATION_REGISTRY } from './mutationRegistry.js';
import { applyMutationDescriptor } from './mutationRunner.js';

export function runMutationEngine(input: string) {
  if (typeof input !== 'string' || input.trim().length === 0) {
    throw new Error('BLOCKED: mutation engine requires non-empty input text.');
  }

  if (MUTATION_REGISTRY.length === 0) {
    throw new Error('BLOCKED: mutation registry is empty; no mutation execution is claimable.');
  }

  return MUTATION_REGISTRY.map((mutation) => applyMutationDescriptor(input, mutation));
}
