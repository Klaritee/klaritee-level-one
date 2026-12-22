import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

const LEGAL_EVIDENCE_STATES = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
const LEGAL_TRUTH_STATES = ['TRUE', 'FALSE', 'BLOCKED'];

describe('Full Doctrine Trace Integrity', () => {
  const text = 'Following up on your Q2 blocker. This guide covers the three failure modes your team hit. Reply approve before the deadline.';
  const result = runFullDoctrineRelay(text);

  it('every doctrine result has variables with scores', () => {
    for (const hop of result.chain) {
      const varKeys = Object.keys(hop.result.variables);
      expect(varKeys.length).toBeGreaterThan(0);
      for (const key of varKeys) {
        expect(typeof hop.result.variables[key].score).toBe('number');
      }
    }
  });

  it('every variable has legal evidence and truth states', () => {
    for (const hop of result.chain) {
      for (const [, v] of Object.entries(hop.result.variables)) {
        expect(LEGAL_EVIDENCE_STATES).toContain(v.evidenceState);
        expect(LEGAL_TRUTH_STATES).toContain(v.truthState);
      }
    }
  });

  it('every doctrine result has reason codes', () => {
    for (const hop of result.chain) {
      expect(Array.isArray(hop.result.doctrineReasonCodes)).toBe(true);
    }
  });

  it('backward trace contains all 7 doctrine entries in reverse', () => {
    expect(result.backwardTrace.chain.map(e => e.doctrineId)).toEqual(['MCI', 'RATH', 'MFDX', 'MTE', 'FVR', 'NTI', 'RPI', 'OGC', 'ESG', 'CTS', 'RTI', 'ILS']);
  });

  it('backward trace entries have scores and reason codes', () => {
    for (const entry of result.backwardTrace.chain) {
      expect(typeof entry.scores.base).toBe('number');
      expect(typeof entry.scores.final).toBe('number');
      expect(Array.isArray(entry.reasonCodes)).toBe(true);
      expect(typeof entry.band).toBe('string');
    }
  });

  it('backward trace baton fields match forward baton fields', () => {
    for (let i = 0; i < 12; i++) {
      const forwardBaton = result.batonLineage[i];
      const backwardEntry = result.backwardTrace.chain[11 - i];
      expect(backwardEntry.doctrineId).toBe(forwardBaton.doctrineId);
      expect(JSON.stringify(backwardEntry.batonFields)).toBe(JSON.stringify(forwardBaton.fields));
    }
  });

  it('batonConsumption is explicitly labeled for each doctrine', () => {
    expect(result.chain[0].result.batonConsumption).toBe('NATIVE_RUNTIME');
    for (let i = 1; i < result.chain.length; i++) {
      expect(['NATIVE_RUNTIME', 'RELAY_BRIDGED', 'STRUCTURAL_ONLY']).toContain(result.chain[i].result.batonConsumption);
    }
  });
});
