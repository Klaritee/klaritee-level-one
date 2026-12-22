import { extractFVRInputFromText } from '../../../src/focus/admin/fvr-lab/textToFVRInput';
import { runFVRKernel } from '../../../src/verification/doctrines/fvr/engine/runFVRKernel';
import { runFullDoctrineRelay } from '../../../src/verification/runtime/relay/runFullDoctrineRelay';

function runFVR(text: string) {
  const { contract } = extractFVRInputFromText(text);
  return runFVRKernel(contract);
}

describe('FVR Live Runtime Checks', () => {
  it('CASE 1: Low friction / high value', () => {
    const result = runFVR('The data shows the root cause is the config change. This will resolve your blocker and save your team 4 hours this week. Just reply approve.');
    console.log(`CASE 1: fvr=${result.fvr.toFixed(3)} band=${result.band} friction=${result.friction.toFixed(3)} value=${result.value.toFixed(3)}`);
    console.log(`  codes: [${result.doctrineReasonCodes.join(', ')}]`);
    expect(result.value).toBeGreaterThan(result.friction);
    expect(result.baton.doctrineId).toBe('FVR');
  });

  it('CASE 2: Acceptable balanced', () => {
    const result = runFVR('Per our call, I reviewed your pipeline data and identified two stages where deals are stalling. Schedule a call this week to review the attached report and decide on next steps.');
    console.log(`CASE 2: fvr=${result.fvr.toFixed(3)} band=${result.band} friction=${result.friction.toFixed(3)} value=${result.value.toFixed(3)}`);
    expect(Number.isFinite(result.fvr)).toBe(true);
  });

  it('CASE 3: Inefficient', () => {
    const result = runFVR('Please review the entire document and compile a report. Then coordinate across departments and schedule with multiple stakeholders. Set up the configuration and fill out the form. Also follow up next week.');
    console.log(`CASE 3: fvr=${result.fvr.toFixed(3)} band=${result.band} friction=${result.friction.toFixed(3)} value=${result.value.toFixed(3)}`);
    expect(result.friction).toBeGreaterThan(0.1);
  });

  it('CASE 4: Rejection likely', () => {
    const result = runFVR('Please review the entire 50-page document and compile a report. Coordinate across three departments. Schedule with multiple stakeholders and gather your team. Create a presentation. Then follow up and set up the configuration. Fill out the form and monitor ongoing.');
    console.log(`CASE 4: fvr=${result.fvr.toFixed(3)} band=${result.band} friction=${result.friction.toFixed(3)} value=${result.value.toFixed(3)}`);
    console.log(`  codes: [${result.doctrineReasonCodes.join(', ')}]`);
    expect(result.friction).toBeGreaterThan(result.value);
  });

  it('CASE 5: Value shell (appears valuable but empty)', () => {
    const result = runFVR('Hope you are doing well. Just wanted to share this. Let me know what you think. Happy to chat whenever you get a chance. Feel free to reach out if interested.');
    console.log(`CASE 5: fvr=${result.fvr.toFixed(3)} band=${result.band} friction=${result.friction.toFixed(3)} value=${result.value.toFixed(3)}`);
    expect(Number.isFinite(result.fvr)).toBe(true);
  });

  it('FULL RELAY: FVR in 8-doctrine chain', () => {
    const text = 'Following up on your deployment blocker. The data shows the root cause. This will resolve your issue and save your team time. Reply approve before Friday.';
    const result = runFullDoctrineRelay(text);
    console.log(`FULL RELAY: chain=[${result.chain.map(h => h.doctrineId).join('→')}]`);
    console.log(`  backward=[${result.backwardTrace.chain.map(e => e.doctrineId).join('→')}]`);
    console.log(`  replay=${result.replayVerification.passed} deterministic=${result.deterministic}`);
    const fvr = result.chain[7];
    console.log(`  FVR fvr=${fvr.result.scores.final.toFixed(3)} band=${fvr.result.band} priorBaton=${fvr.priorBaton?.doctrineId}`);

    expect(result.chain.length).toBe(12);
    expect(result.chain[7].doctrineId).toBe('FVR');
    expect(result.backwardTrace.chain[0].doctrineId).toBe('MCI');
    expect(result.backwardTrace.chain[11].doctrineId).toBe('ILS');
    expect(result.replayVerification.passed).toBe(true);
    expect(result.deterministic).toBe(true);
  });
});
