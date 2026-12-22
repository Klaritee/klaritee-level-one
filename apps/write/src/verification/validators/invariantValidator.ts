import { findStructuralNullPaths } from '../runtime/findStructuralNulls.js';

const VALID_TRUTH_STATES = new Set(['TRUE', 'FALSE', 'BLOCKED']);

export function runInvariantValidation(result: any) {
  const failures: string[] = [];

  if (!result || typeof result !== 'object') {
    return {
      pass: false,
      failures: ['RESULT_MISSING_OR_NON_OBJECT'],
    };
  }

  const structuralNulls = findStructuralNullPaths(result);
  if (structuralNulls.length > 0) {
    failures.push('NULL_DETECTED');
  }

  const serialized = JSON.stringify(result);
  if (serialized.includes('UNKNOWN')) {
    failures.push('UNKNOWN_DETECTED');
  }

  const signals = result.signals;
  if (!signals || typeof signals !== 'object' || Object.keys(signals).length === 0) {
    failures.push('MISSING_SIGNALS');
  }

  for (const [doctrine, signal] of Object.entries(signals || {})) {
    if (!signal || typeof signal !== 'object') {
      failures.push(`SIGNAL_NON_OBJECT:${doctrine}`);
      continue;
    }

    const variables = (signal as any).variables;
    if (!variables || typeof variables !== 'object' || Object.keys(variables).length === 0) {
      failures.push(`EMPTY_VARIABLE_PACKET:${doctrine}`);
      continue;
    }

    for (const [variable, packet] of Object.entries(variables)) {
      if (!packet || typeof packet !== 'object') {
        failures.push(`VARIABLE_PACKET_NON_OBJECT:${doctrine}.${variable}`);
        continue;
      }

      const truthState = (packet as any).truthState;
      if (!VALID_TRUTH_STATES.has(truthState)) {
        failures.push(`ILLEGAL_TRUTH_STATE:${doctrine}.${variable}`);
      }

      if (typeof (packet as any).evidenceState !== 'string' || (packet as any).evidenceState.length === 0) {
        failures.push(`MISSING_EVIDENCE_STATE:${doctrine}.${variable}`);
      }

      const witnessChain = (packet as any).witnessChain;
      if (!Array.isArray(witnessChain) || witnessChain.length === 0) {
        failures.push(`MISSING_WITNESS_CHAIN:${doctrine}.${variable}`);
      }
    }
  }

  return {
    pass: failures.length === 0,
    failures,
    nullPaths: structuralNulls,
  };
}
