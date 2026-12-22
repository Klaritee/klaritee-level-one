/**
 * Adversarial Relay Integration Tests
 *
 * Runs all 31 adversarial fixtures through the full chained doctrine relay
 * (ILS→RTI→CTS→ESG→OGC→RPI) and verifies:
 * - relay completes for every adversarial text
 * - baton lineage exists at every hop
 * - backward trace exists
 * - replay determinism holds
 * - outputs are doctrine-shaped (not broken by adversarial input)
 */
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';

describe('Adversarial Relay Integration', () => {
  it('registry has all 31 adversarial fixtures', () => {
    expect(ADVERSARIAL_SCENARIO_REGISTRY.length).toBeGreaterThanOrEqual(31);
  });

  describe('full relay execution for each adversarial fixture', () => {
    for (const fixture of ADVERSARIAL_SCENARIO_REGISTRY) {
      describe(`${fixture.fixtureId} [${fixture.family}]`, () => {
        const result = runFullDoctrineRelay(fixture.input.text);

        it('relay completes with all 12 doctrines', () => {
          expect(result.chain.length).toBe(12);
          expect(result.chain.map(h => h.doctrineId)).toEqual(['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI']);
        });

        it('baton lineage has 12 entries', () => {
          expect(result.batonLineage.length).toBe(12);
          for (const b of result.batonLineage) {
            expect(Object.keys(b.fields).length).toBeGreaterThan(0);
          }
        });

        it('backward trace exists MTE→ILS', () => {
          expect(result.backwardTrace.chain.length).toBe(12);
          expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
          expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
        });

        it('replay is deterministic', () => {
          expect(result.replayVerification.passed).toBe(true);
          expect(result.deterministic).toBe(true);
        });

        it('every doctrine has valid evidence and truth states', () => {
          const LEGAL_EVIDENCE = ['PRESENT', 'ABSENT_EXPECTED', 'ABSENT_ACCEPTABLE', 'MISALIGNED', 'SUPPRESSED', 'FRAGMENTED', 'CONFLICTING', 'INSUFFICIENT_SCOPE'];
          const LEGAL_TRUTH = ['TRUE', 'FALSE', 'BLOCKED'];
          for (const hop of result.chain) {
            for (const [, v] of Object.entries(hop.result.variables)) {
              expect(LEGAL_EVIDENCE).toContain(v.evidenceState);
              expect(LEGAL_TRUTH).toContain(v.truthState);
            }
          }
        });
      });
    }
  });

  it('adversarial gate summary: all fixtures pass relay integrity', () => {
    const failures: string[] = [];
    for (const fixture of ADVERSARIAL_SCENARIO_REGISTRY) {
      try {
        const result = runFullDoctrineRelay(fixture.input.text);
        if (!result.deterministic) failures.push(`${fixture.fixtureId}: non-deterministic`);
        if (result.chain.length !== 12) failures.push(`${fixture.fixtureId}: chain incomplete`);
        if (result.batonLineage.length !== 12) failures.push(`${fixture.fixtureId}: baton lineage incomplete`);
      } catch (e) {
        failures.push(`${fixture.fixtureId}: threw ${(e as Error).message}`);
      }
    }
    expect(failures).toEqual([]);
  });
});
