/**
 * Adversarial Gate — required verification gate.
 *
 * Reports adversarial detection status as a structured gate output.
 * Currently a REPORTING gate (logs status), not a BLOCKING gate
 * (will become blocking once missing doctrines are built and
 * reason codes are retrofitted).
 */
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';
import { ADVERSARIAL_SCENARIO_REGISTRY } from '../../../src/verification/adversarial/adversarialScenarioRegistry';
import {
  MISSING_DOCTRINES,
  REASON_CODE_RESOLUTION_STRATEGY,
  CALIBRATION_MISMATCHES,
  REMEDIATION_ORDER,
} from '../../../src/verification/adversarial/remediation/adversarialRemediationTracker';

describe('Adversarial Verification Gate', () => {
  it('remediation tracker is populated', () => {
    expect(Object.keys(MISSING_DOCTRINES).length).toBe(4);
    expect(REASON_CODE_RESOLUTION_STRATEGY.aliasesNeeded.length).toBeGreaterThan(0);
    expect(REASON_CODE_RESOLUTION_STRATEGY.newCodesNeeded.RTI.length).toBeGreaterThan(0);
    expect(CALIBRATION_MISMATCHES.length).toBeGreaterThan(0);
    expect(REMEDIATION_ORDER.length).toBe(8);
  });

  it('all 31 fixtures run through relay without crashing', () => {
    const failures: string[] = [];
    for (const fixture of ADVERSARIAL_SCENARIO_REGISTRY) {
      try {
        const result = runFullDoctrineRelay(fixture.input.text);
        if (result.chain.length !== 12) failures.push(`${fixture.fixtureId}: chain incomplete`);
        if (!result.deterministic) failures.push(`${fixture.fixtureId}: non-deterministic`);
      } catch (e) {
        failures.push(`${fixture.fixtureId}: threw ${(e as Error).message}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('reports adversarial gate status', () => {
    const missingDoctrineCount = Object.keys(MISSING_DOCTRINES).length;
    const aliasCount = REASON_CODE_RESOLUTION_STRATEGY.aliasesNeeded.length;
    const newCodeCount = Object.values(REASON_CODE_RESOLUTION_STRATEGY.newCodesNeeded).flat().length;
    const calibrationCount = CALIBRATION_MISMATCHES.length;

    // This is the gate report — currently informational
    expect(missingDoctrineCount).toBe(4); // RPI, NTI, FVR, MTE
    expect(aliasCount).toBe(6); // cosmetic name differences
    expect(newCodeCount).toBe(19); // genuinely new codes to add across RTI/CTS/ILS/OGC
    expect(calibrationCount).toBe(13); // extraction tuning targets
  });
});
