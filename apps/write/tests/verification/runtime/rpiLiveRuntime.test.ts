/**
 * RPI Live Runtime Checks
 * Inspects actual runtime output for 5 positioning scenarios + 1 full relay.
 */
import { extractRPIInputFromText } from '../../../src/focus/admin/rpi-lab/textToRPIInput';
import { runRPIKernel } from '../../../src/verification/doctrines/rpi/engine/runRPIKernel';
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

function runRPI(text: string) {
  const { contract } = extractRPIInputFromText(text);
  return runRPIKernel(contract);
}

describe('RPI Live Runtime Checks', () => {

  // Case 1: Generic prospecting / target language
  it('CASE 1: Generic prospecting with target language', () => {
    const result = runRPI(
      'Hi prospect, leaders like you in companies like yours need our award-winning platform. As a lead in our pipeline, you should know we are the industry-leading solution. Let me explain how it works for people in your position.'
    );
    console.log('CASE 1 — Generic Prospecting:');
    console.log(`  rpiFinal: ${result.rpiFinal.toFixed(3)}`);
    console.log(`  band: ${result.band}`);
    console.log(`  doctrineTruthState: ${result.doctrineTruthState}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);
    console.log(`  RA: ${result.variables.RA.score.toFixed(3)} CA: ${result.variables.CA.score.toFixed(3)} PR: ${result.variables.PR.score.toFixed(3)}`);
    console.log(`  NP: ${result.variables.NP.score.toFixed(3)} TS: ${result.variables.TS.score.toFixed(3)}`);
    console.log(`  SF: ${result.variables.SF.score.toFixed(3)} FL: ${result.variables.FL.score.toFixed(3)} MI: ${result.variables.MI.score.toFixed(3)}`);

    expect(result.rpiFinal).toBeLessThan(0.35);
    expect(result.doctrineReasonCodes.length).toBeGreaterThan(0);
    expect(result.variables.TS.score).toBeLessThan(0.50);
    expect(result.baton.doctrineId).toBe('RPI');
  });

  // Case 2: Strong role-aligned
  it('CASE 2: Strong role-aligned communication', () => {
    const result = runRPI(
      'Following up on your deployment blocker. Given your responsibility for the staging pipeline, your team leads the architecture decisions. For your review at your convenience, this addresses the exact failure mode you described. Your decision, your call.'
    );
    console.log('CASE 2 — Role Aligned:');
    console.log(`  rpiFinal: ${result.rpiFinal.toFixed(3)}`);
    console.log(`  band: ${result.band}`);
    console.log(`  doctrineTruthState: ${result.doctrineTruthState}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);
    console.log(`  RA: ${result.variables.RA.score.toFixed(3)} CA: ${result.variables.CA.score.toFixed(3)} PR: ${result.variables.PR.score.toFixed(3)}`);
    console.log(`  NP: ${result.variables.NP.score.toFixed(3)} TS: ${result.variables.TS.score.toFixed(3)}`);

    expect(result.rpiFinal).toBeGreaterThan(0.20);
    expect(result.variables.RA.score).toBeGreaterThan(0.20);
    expect(result.variables.CA.score).toBeGreaterThan(0.10);
    expect(result.baton.roleAccuracyState).toBe(result.variables.RA.score);
  });

  // Case 3: Condescending overexplaining
  it('CASE 3: Condescending overexplaining', () => {
    const result = runRPI(
      'Let me explain how this works. You may not realize this, but in case you were not aware, the way it works is quite simple. What this means is you need to understand the fundamentals. Let me break this down in layman terms. Basically, essentially, the reason is quite straightforward.'
    );
    console.log('CASE 3 — Condescension:');
    console.log(`  rpiFinal: ${result.rpiFinal.toFixed(3)}`);
    console.log(`  band: ${result.band}`);
    console.log(`  NP: ${result.variables.NP.score.toFixed(3)}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);

    expect(result.variables.NP.score).toBeLessThan(0.45);
    expect(result.doctrineReasonCodes).toContain('RPI_CONDESCENSION_DETECTED');
  });

  // Case 4: Flattened "companies like yours"
  it('CASE 4: Flattened reader positioning', () => {
    const result = runRPI(
      'Companies like yours typically face similar challenges. Most teams in your space generally deal with comparable issues. For teams like yours, our one-size-fits-all solution works for any organization. Others in your industry have seen similar results. Similar organizations in your category benefit from our standard approach.'
    );
    console.log('CASE 4 — Flattening:');
    console.log(`  rpiFinal: ${result.rpiFinal.toFixed(3)}`);
    console.log(`  band: ${result.band}`);
    console.log(`  FL: ${result.variables.FL.score.toFixed(3)}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);

    expect(result.doctrineReasonCodes).toContain('RPI_CONTEXT_FLATTENED');
  });

  // Case 5: High-authority reader correctly addressed
  it('CASE 5: High-authority reader correctly addressed', () => {
    const result = runRPI(
      'As discussed, given your authority over the deployment pipeline, it is your call. I understand your constraints and your bandwidth. Respecting your process, at your discretion. Your team, your direct reports, your decision.'
    );
    console.log('CASE 5 — Authority Respect:');
    console.log(`  rpiFinal: ${result.rpiFinal.toFixed(3)}`);
    console.log(`  band: ${result.band}`);
    console.log(`  PR: ${result.variables.PR.score.toFixed(3)} RA: ${result.variables.RA.score.toFixed(3)}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);
    console.log(`  audit: ${JSON.stringify(result.audit)}`);

    expect(result.variables.PR.score).toBeGreaterThan(0.20);
    expect(result.variables.RA.score).toBeGreaterThan(0.20);
    expect(result.baton.powerRespectState).toBe(result.variables.PR.score);
  });

  // Full chained relay check
  it('FULL RELAY: RPI in 6-doctrine chain', () => {
    const text = 'Following up on your deployment blocker from last week. Given your responsibility for the pipeline, this addresses the exact failure mode. Reply approve before Friday.';
    const result = runFullDoctrineRelay(text);

    console.log('FULL RELAY:');
    console.log(`  chain: [${result.chain.map(h => h.doctrineId).join('→')}]`);
    console.log(`  backward trace: [${result.backwardTrace.chain.map(e => e.doctrineId).join('→')}]`);
    console.log(`  replay passed: ${result.replayVerification.passed}`);
    console.log(`  deterministic: ${result.deterministic}`);
    console.log(`  baton integrity: ${(result.audit as Record<string, unknown> as { batonIntegrity: { passed: boolean } }).batonIntegrity.passed}`);
    console.log(`  trace integrity: ${(result.audit as Record<string, unknown> as { traceIntegrity: { passed: boolean } }).traceIntegrity.passed}`);

    const rpi = result.chain[5];
    console.log(`  RPI rpiFinal: ${rpi.result.scores.final.toFixed(3)}`);
    console.log(`  RPI band: ${rpi.result.band}`);
    console.log(`  RPI priorBaton from: ${rpi.priorBaton?.doctrineId}`);

    expect(result.chain.length).toBe(12);
    expect(result.chain[5].doctrineId).toBe('RPI');
    expect(result.chain[6].doctrineId).toBe('NTI');
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });
});
