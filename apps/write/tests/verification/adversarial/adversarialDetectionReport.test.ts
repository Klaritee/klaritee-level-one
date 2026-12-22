/**
 * Adversarial Detection Report
 * Runs all 31 adversarial fixtures through the real relay and checks
 * whether the doctrines actually DETECT the adversarial deceptions
 * by comparing expected evidence states and reason codes.
 */
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';

type CheckResult = {
  doctrine: string;
  variable?: string;
  reasonCode?: string;
  status: string;
  expected?: string;
  actual?: string;
  score?: number;
};

describe('Adversarial Detection Accuracy Report', () => {
  const allResults: Array<{
    fixtureId: string;
    family: string;
    severity: string;
    checks: CheckResult[];
    passCount: number;
    failCount: number;
  }> = [];

  for (const fixture of ADVERSARIAL_SCENARIO_REGISTRY) {
    describe(`${fixture.fixtureId} [${fixture.family}]`, () => {
      const relay = runFullDoctrineRelay(fixture.input.text);
      const checks: CheckResult[] = [];

      for (const expected of fixture.expectedCorrectResponses) {
        const hop = relay.chain.find(h => h.doctrineId === expected.doctrine);

        if (expected.variable && expected.expectedEvidenceState) {
          const varKey = expected.variable;
          const vars = hop?.result.variables ?? {};
          const v = vars[varKey] ?? vars[varKey.toLowerCase()];

          if (!v) {
            checks.push({ doctrine: expected.doctrine, variable: varKey, status: 'VARIABLE_NOT_FOUND' });
          } else {
            checks.push({
              doctrine: expected.doctrine, variable: varKey,
              status: v.evidenceState === expected.expectedEvidenceState ? 'PASS' : 'EVIDENCE_MISMATCH',
              expected: expected.expectedEvidenceState, actual: v.evidenceState, score: v.score,
            });
          }
        }

        if (expected.expectedReasonCodes) {
          const allCodes: string[] = [...(hop?.result.doctrineReasonCodes ?? [])];
          if (hop) {
            for (const vv of Object.values(hop.result.variables)) {
              allCodes.push(...vv.reasonCodes);
            }
          }
          for (const code of expected.expectedReasonCodes) {
            checks.push({
              doctrine: expected.doctrine, reasonCode: code,
              status: allCodes.includes(code) ? 'PASS' : 'REASON_CODE_MISSING',
            });
          }
        }
      }

      const passCount = checks.filter(c => c.status === 'PASS').length;
      const failCount = checks.filter(c => c.status !== 'PASS').length;
      allResults.push({ fixtureId: fixture.fixtureId, family: fixture.family, severity: fixture.severity, checks, passCount, failCount });

      it(`detection checks: ${checks.length} total`, () => {
        // This test logs failures but does not fail the suite —
        // adversarial detection accuracy is a calibration metric, not a gate.
        // The relay infrastructure gate (adversarialRelay.test.ts) handles hard failures.
        for (const c of checks) {
          if (c.status === 'EVIDENCE_MISMATCH') {
            console.log(`  ${fixture.fixtureId} ${c.doctrine}.${c.variable}: expected=${c.expected} actual=${c.actual} score=${c.score?.toFixed(3)}`);
          } else if (c.status === 'REASON_CODE_MISSING') {
            console.log(`  ${fixture.fixtureId} ${c.doctrine}: missing reason code ${c.reasonCode}`);
          } else if (c.status === 'VARIABLE_NOT_FOUND') {
            console.log(`  ${fixture.fixtureId} ${c.doctrine}.${c.variable}: variable not found`);
          }
        }
        expect(checks.length).toBeGreaterThan(0);
      });
    });
  }

  afterAll(() => {
    const totalChecks = allResults.reduce((s, r) => s + r.checks.length, 0);
    const totalPass = allResults.reduce((s, r) => s + r.passCount, 0);
    const totalFail = allResults.reduce((s, r) => s + r.failCount, 0);
    const fixturePass = allResults.filter(r => r.failCount === 0).length;
    const fixtureFail = allResults.filter(r => r.failCount > 0).length;

    console.log('\n=== ADVERSARIAL DETECTION REPORT ===');
    console.log(`Fixtures: ${allResults.length} total, ${fixturePass} fully detected, ${fixtureFail} with gaps`);
    console.log(`Checks: ${totalChecks} total, ${totalPass} pass, ${totalFail} fail`);
    console.log(`Detection rate: ${(totalPass / Math.max(1, totalChecks) * 100).toFixed(1)}%`);
    console.log('');

    for (const r of allResults) {
      const icon = r.failCount === 0 ? 'DETECTED' : 'GAP';
      console.log(`${r.fixtureId} [${r.family}] ${r.severity}: ${icon} (${r.passCount}/${r.passCount + r.failCount})`);
    }

    // Failure detail
    const failedFixtures = allResults.filter(r => r.failCount > 0);
    if (failedFixtures.length > 0) {
      console.log('\n=== DETECTION GAPS ===');
      for (const r of failedFixtures) {
        for (const c of r.checks.filter(c => c.status !== 'PASS')) {
          if (c.status === 'EVIDENCE_MISMATCH') {
            console.log(`${r.fixtureId}: ${c.doctrine}.${c.variable} expected=${c.expected} actual=${c.actual} score=${c.score?.toFixed(3)}`);
          } else if (c.status === 'REASON_CODE_MISSING') {
            console.log(`${r.fixtureId}: ${c.doctrine} missing ${c.reasonCode}`);
          } else if (c.status === 'VARIABLE_NOT_FOUND') {
            console.log(`${r.fixtureId}: ${c.doctrine}.${c.variable} NOT FOUND`);
          }
        }
      }
    }
  });
});
