import { assertReplayEquivalence } from '../../../src/verification/runtime/relay/assertReplayEquivalence';
import { assertBatonIntegrity } from '../../../src/verification/runtime/relay/assertBatonIntegrity';
import { assertTraceIntegrity } from '../../../src/verification/runtime/relay/assertTraceIntegrity';
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import type { RelayHop, NormalizedBaton, BackwardTrace } from '../../../src/verification/runtime/relay/contracts';

describe('Relay failure detection', () => {
  it('assertReplayEquivalence fails on mismatched chains', () => {
    const result = runFullDoctrineRelay('Test text for mismatch detection.');
    // Tamper with replay chain to simulate mismatch
    const tamperedChain = JSON.parse(JSON.stringify(result.chain)) as RelayHop[];
    tamperedChain[0].result.scores.final = 0.999;
    const eq = assertReplayEquivalence(result.chain, result.batonLineage, tamperedChain, result.batonLineage);
    expect(eq.passed).toBe(false);
    expect(eq.details).toContain('MISMATCH');
  });

  it('assertBatonIntegrity fails when baton has no fields', () => {
    const result = runFullDoctrineRelay('Test text for baton failure.');
    const tamperedChain = JSON.parse(JSON.stringify(result.chain)) as RelayHop[];
    tamperedChain[2].baton.fields = {};
    const integrity = assertBatonIntegrity(tamperedChain, result.batonLineage);
    expect(integrity.passed).toBe(false);
    expect(integrity.failures.length).toBeGreaterThan(0);
    expect(integrity.failures.some(f => f.includes('no fields'))).toBe(true);
  });

  it('assertBatonIntegrity fails when priorBaton is missing at non-ILS hop', () => {
    const result = runFullDoctrineRelay('Test text for prior baton failure.');
    const tamperedChain = JSON.parse(JSON.stringify(result.chain)) as RelayHop[];
    tamperedChain[3].priorBaton = null;
    const integrity = assertBatonIntegrity(tamperedChain, result.batonLineage);
    expect(integrity.passed).toBe(false);
    expect(integrity.failures.some(f => f.includes('missing priorBaton'))).toBe(true);
  });

  it('assertTraceIntegrity fails when backward trace has wrong order', () => {
    const result = runFullDoctrineRelay('Test text for trace order failure.');
    const tamperedTrace: BackwardTrace = {
      ...result.backwardTrace,
      chain: [...result.backwardTrace.chain].sort(() => 0.5 - Math.random()),
    };
    // Only test if the random sort actually reordered
    if (JSON.stringify(tamperedTrace.chain.map(e => e.doctrineId)) !== JSON.stringify(['MCI', 'RATH', 'MFDX', 'MTE', 'FVR', 'NTI', 'RPI', 'OGC', 'ESG', 'CTS', 'RTI', 'ILS'])) {
      const traceResult = assertTraceIntegrity(result.chain, tamperedTrace);
      expect(traceResult.passed).toBe(false);
    }
  });

  it('assertTraceIntegrity fails when backward trace baton fields mismatch', () => {
    const result = runFullDoctrineRelay('Test text for baton field mismatch.');
    const tamperedTrace: BackwardTrace = JSON.parse(JSON.stringify(result.backwardTrace));
    tamperedTrace.chain[0].batonFields = { tampered: true };
    const traceResult = assertTraceIntegrity(result.chain, tamperedTrace);
    expect(traceResult.passed).toBe(false);
    expect(traceResult.failures.some(f => f.includes('baton fields mismatch'))).toBe(true);
  });

  it('assertBatonIntegrity fails when baton lineage has wrong length', () => {
    const result = runFullDoctrineRelay('Test text for lineage length.');
    const shortLineage = result.batonLineage.slice(0, 3);
    const integrity = assertBatonIntegrity(result.chain, shortLineage);
    expect(integrity.passed).toBe(false);
    expect(integrity.failures.some(f => f.includes('length'))).toBe(true);
  });
});
