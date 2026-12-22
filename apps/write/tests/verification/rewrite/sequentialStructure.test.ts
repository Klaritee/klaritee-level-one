import { computeSequentialSignals } from '../../../src/engine/parsing/sequentialStructureAnalysis';

describe('Sequential Structure Analysis', () => {
  it('detects value-first when value precedes ask', () => {
    const signals = computeSequentialSignals('This will resolve your staging blocker. The data shows the root cause. Reply approve before Friday.');
    expect(signals.valueFirstScore).toBeGreaterThan(0.4);
    expect(signals.askFirstPenalty).toBeLessThan(0.3);
  });

  it('detects ask-first when ask precedes value', () => {
    const signals = computeSequentialSignals('Please approve this now. Schedule a call this week. Here is why it matters.');
    expect(signals.askFirstPenalty).toBeGreaterThan(0.2);
  });

  it('detects terminal weakening', () => {
    const signals = computeSequentialSignals('Following up on your deployment blocker. The data shows the root cause is clear. However the problem is growing. Let me know whenever. Feel free to reach out. Happy to chat.');
    expect(signals.terminalWeakeningPenalty).toBeGreaterThan(0.3);
  });

  it('continuity progression scores well with context + tension + action', () => {
    const signals = computeSequentialSignals('Following up on our discussion. However, the problem is growing. This leads to a clear next step. Reply approve.');
    expect(signals.continuityProgressionScore).toBeGreaterThan(0.5);
  });

  it('sequence integrity composite is bounded [0,1]', () => {
    const s1 = computeSequentialSignals('Hello.');
    const s2 = computeSequentialSignals('Following up on your deployment blocker. The data shows the root cause. Reply approve before Friday and the fix ships.');
    expect(s1.sequenceIntegrityScore).toBeGreaterThanOrEqual(0);
    expect(s1.sequenceIntegrityScore).toBeLessThanOrEqual(1);
    expect(s2.sequenceIntegrityScore).toBeGreaterThanOrEqual(0);
    expect(s2.sequenceIntegrityScore).toBeLessThanOrEqual(1);
  });

  it('deterministic', () => {
    const text = 'The fix resolves your issue. Reply approve.';
    expect(JSON.stringify(computeSequentialSignals(text))).toBe(JSON.stringify(computeSequentialSignals(text)));
  });
});
