import type { MutationApplicationResult, MutationDescriptor } from './mutationDescriptor.js';

function throwUnsupportedMutationEngine(descriptor: MutationDescriptor): never {
  throw new Error(
    `BLOCKED: mutation descriptor ${descriptor.mutationId} (${descriptor.mutationType}) cannot be executed honestly until doctrine-aware mutation semantics and witness-aware re-evaluation are implemented.`,
  );
}

export function applyMutationDescriptor(
  text: string,
  descriptor: MutationDescriptor,
): MutationApplicationResult {
  void text;
  return throwUnsupportedMutationEngine(descriptor);
}

export function applyMutationDescriptors(
  text: string,
  descriptors: MutationDescriptor[],
): MutationApplicationResult[] {
  void text;
  return descriptors.map((descriptor) => throwUnsupportedMutationEngine(descriptor));
}
