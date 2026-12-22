import { findStructuralNullPaths } from '../runtime/findStructuralNulls.js';

export function runPass5Structural(result: any) {
  const failures: string[] = [];

  if (!result || typeof result !== 'object') {
    return { pass: false, failures: ['Result payload is missing or non-object.'] };
  }

  const nullPaths = findStructuralNullPaths(result);
  if (nullPaths.length > 0) {
    failures.push(`Null detected in verification payload at: ${nullPaths.join(', ')}`);
  }

  if (JSON.stringify(result).includes('UNKNOWN')) {
    failures.push('Unknown marker detected in verification payload.');
  }

  const invariants = result.invariants;
  if (!invariants || typeof invariants !== 'object') {
    failures.push('Invariant block missing.');
  } else {
    if (invariants.nullDetected === true) failures.push('Invariant nullDetected is true.');
    if (invariants.unknownDetected === true) failures.push('Invariant unknownDetected is true.');
    if ((invariants.orphanVariables ?? 0) > 0) failures.push('Invariant orphanVariables > 0.');
    if ((invariants.orphanWitnesses ?? 0) > 0) failures.push('Invariant orphanWitnesses > 0.');
    if (Array.isArray(invariants.illegalStates) && invariants.illegalStates.length > 0) {
      failures.push('Invariant illegalStates is non-empty.');
    }
  }

  return {
    pass: failures.length === 0,
    failures,
  };
}
