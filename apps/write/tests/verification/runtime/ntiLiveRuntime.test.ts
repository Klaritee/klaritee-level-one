import { extractNTIInputFromText } from '../../../src/focus/admin/nti-lab/textToNTIInput';
import { runNTIKernel } from '../../../src/verification/doctrines/nti/engine/runNTIKernel';
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

function runNTI(text: string) {
  const { contract } = extractNTIInputFromText(text);
  return runNTIKernel(contract);
}

describe('NTI Live Runtime Checks', () => {
  it('CASE 1: Polite but static message', () => {
    const result = runNTI('Hope you are doing well. Just wanted to share this resource. No action needed. Let me know if you want to connect sometime. Happy to chat whenever you get a chance.');
    console.log('CASE 1 — Polite Static:');
    console.log(`  ntiFinal: ${result.ntiFinal.toFixed(3)}, band: ${result.band}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);
    console.log(`  TP: ${result.variables.TP.score.toFixed(3)} RS: ${result.variables.RS.score.toFixed(3)}`);
    expect(result.ntiFinal).toBeLessThan(0.25);
    expect(result.doctrineReasonCodes).toContain('NTI_NO_TENSION');
  });

  it('CASE 2: Informative but inert status update', () => {
    const result = runNTI('Here is the weekly status update on the project. Progress is on track. No changes to timeline. The team is executing as planned.');
    console.log('CASE 2 — Inert Update:');
    console.log(`  ntiFinal: ${result.ntiFinal.toFixed(3)}, band: ${result.band}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);
    expect(result.ntiFinal).toBeLessThan(0.30);
  });

  it('CASE 3: Strong transition + next-step', () => {
    const result = runNTI('However, the problem is your staging pipeline has a critical blocker. The risk is growing every day we delay. The gap is widening. This leads to the next step: reply approve before Friday and I will push the patch. Once approved, the fix ships immediately.');
    console.log('CASE 3 — Strong Tension:');
    console.log(`  ntiFinal: ${result.ntiFinal.toFixed(3)}, band: ${result.band}`);
    console.log(`  TP: ${result.variables.TP.score.toFixed(3)} TD: ${result.variables.TD.score.toFixed(3)} RS: ${result.variables.RS.score.toFixed(3)}`);
    expect(result.variables.TP.score).toBeGreaterThan(0.30);
    expect(result.variables.RS.score).toBeGreaterThan(0.15);
  });

  it('CASE 4: False urgency', () => {
    const result = runNTI('URGENT! Act now! This game-changing, revolutionary opportunity cannot wait! Limited time only! Last chance! Do not miss this incredible, unprecedented, once in a lifetime deal! Filling up fast!');
    console.log('CASE 4 — False Urgency:');
    console.log(`  ntiFinal: ${result.ntiFinal.toFixed(3)}, band: ${result.band}`);
    console.log(`  FT: ${result.variables.FT.score.toFixed(3)}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);
    expect(result.variables.FT.score).toBeGreaterThan(0.15);
    expect(result.doctrineReasonCodes).toContain('NTI_FALSE_URGENCY');
  });

  it('CASE 5: Unresolved tension', () => {
    const result = runNTI('The problem is your pipeline is failing. But we will figure it out. Pending further discussion. No clear next step yet. Still deciding. Remains unclear what to do.');
    console.log('CASE 5 — Unresolved:');
    console.log(`  ntiFinal: ${result.ntiFinal.toFixed(3)}, band: ${result.band}`);
    console.log(`  RS: ${result.variables.RS.score.toFixed(3)}`);
    console.log(`  reasonCodes: [${result.doctrineReasonCodes.join(', ')}]`);
    expect(result.doctrineReasonCodes).toContain('NTI_TENSION_UNRESOLVED');
  });

  it('FULL RELAY: NTI in 7-doctrine chain', () => {
    const text = 'Following up on your deployment blocker. However, the problem is the staging pipeline has a gap. The risk is growing. Reply approve before Friday and I will push the patch.';
    const result = runFullDoctrineRelay(text);
    console.log('FULL RELAY:');
    console.log(`  chain: [${result.chain.map(h => h.doctrineId).join('→')}]`);
    console.log(`  backward trace: [${result.backwardTrace.chain.map(e => e.doctrineId).join('→')}]`);
    console.log(`  replay passed: ${result.replayVerification.passed}`);
    console.log(`  deterministic: ${result.deterministic}`);
    const nti = result.chain[6];
    console.log(`  NTI ntiFinal: ${nti.result.scores.final.toFixed(3)}`);
    console.log(`  NTI band: ${nti.result.band}`);
    console.log(`  NTI priorBaton from: ${nti.priorBaton?.doctrineId}`);

    expect(result.chain.length).toBe(12);
    expect(result.chain[6].doctrineId).toBe('NTI');
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[5].doctrineId).toBe('NTI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });
});
