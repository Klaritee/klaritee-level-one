/**
 * Asserts trace integrity: reasoning chain is preserved at every doctrine layer.
 */
import type { RelayHop, BackwardTrace } from './contracts';

const LEGAL_EVIDENCE_STATES = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH_STATES = ['TRUE', 'FALSE', 'BLOCKED'];

export type TraceIntegrityResult = {
  passed: boolean;
  failures: string[];
};

export function assertTraceIntegrity(chain: RelayHop[], backwardTrace: BackwardTrace): TraceIntegrityResult {
  const failures: string[] = [];

  // Every doctrine must have variables with valid evidence/truth states
  for (const hop of chain) {
    const varKeys = Object.keys(hop.result.variables);
    if (varKeys.length === 0) failures.push(`${hop.doctrineId}: no variables`);
    for (const [key, v] of Object.entries(hop.result.variables)) {
      if (!LEGAL_EVIDENCE_STATES.includes(v.evidenceState)) {
        failures.push(`${hop.doctrineId}.${key}: illegal evidence state "${v.evidenceState}"`);
      }
      if (!LEGAL_TRUTH_STATES.includes(v.truthState)) {
        failures.push(`${hop.doctrineId}.${key}: illegal truth state "${v.truthState}"`);
      }
    }
    if (!Array.isArray(hop.result.doctrineReasonCodes)) {
      failures.push(`${hop.doctrineId}: missing doctrineReasonCodes`);
    }
    if (typeof hop.result.doctrineTruthState !== 'string') {
      failures.push(`${hop.doctrineId}: missing doctrineTruthState`);
    }
  }

  // Backward trace must be in reverse order
  if (backwardTrace.chain.length !== 12) {
    failures.push(`backward trace has ${backwardTrace.chain.length} entries, expected 12`);
  } else {
    const expected = ['MCI', 'RATH', 'MFDX', 'MTE', 'FVR', 'NTI', 'RPI', 'OGC', 'ESG', 'CTS', 'RTI', 'ILS'];
    const actual = backwardTrace.chain.map(e => e.doctrineId);
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      failures.push(`backward trace order: expected ${expected.join('→')}, got ${actual.join('→')}`);
    }
  }

  // Backward trace baton fields must match forward baton fields
  for (let i = 0; i < chain.length; i++) {
    const forwardBaton = chain[i].baton;
    const backwardEntry = backwardTrace.chain[chain.length - 1 - i];
    if (backwardEntry && JSON.stringify(backwardEntry.batonFields) !== JSON.stringify(forwardBaton.fields)) {
      failures.push(`${forwardBaton.doctrineId}: backward trace baton fields mismatch`);
    }
  }

  return { passed: failures.length === 0, failures };
}
