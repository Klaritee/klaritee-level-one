import { buildSentenceScores } from '../../../src/engine/audit/buildSentenceScores';

describe('Sentence-Level Scoring', () => {
  it('produces non-empty scores for multi-sentence text', () => {
    const scores = buildSentenceScores('Following up on your deployment blocker. The fix resolves the issue. Reply approve before Friday.');
    expect(scores.length).toBe(3);
  });

  it('each sentence has index, text, and constructScores', () => {
    const scores = buildSentenceScores('This resolves your blocker. Reply approve.');
    for (const s of scores) {
      expect(typeof s.index).toBe('number');
      expect(typeof s.text).toBe('string');
      expect(typeof s.constructScores).toBe('object');
    }
  });

  it('sentence indices are sequential from 0', () => {
    const scores = buildSentenceScores('First. Second. Third.');
    expect(scores.map(s => s.index)).toEqual([0, 1, 2]);
  });

  it('sentence texts preserve original content', () => {
    const scores = buildSentenceScores('Following up on your deployment blocker. The fix resolves the issue.');
    expect(scores[0].text).toContain('Following up');
    expect(scores[1].text).toContain('resolves');
  });

  it('construct scores are non-empty for sentences with signals', () => {
    const scores = buildSentenceScores('Following up on our discussion about the deployment pipeline. This will resolve your staging blocker.');
    const first = scores[0];
    expect(Object.keys(first.constructScores).length).toBeGreaterThan(0);
    // "Following up" should score CTS higher
    expect(first.constructScores.CTS).toBeGreaterThan(0.50);
  });

  it('different sentences get different construct profiles', () => {
    const scores = buildSentenceScores('Hope you are doing well. The fix resolves your staging blocker. Reply approve before Friday.');
    // Filler sentence should score ILS low, OGC sentence should score high
    expect(scores[0].constructScores.ILS).toBeLessThan(scores[1].constructScores.ILS ?? 1);
    expect(scores[1].constructScores.OGC).toBeGreaterThan(scores[0].constructScores.OGC ?? 0);
  });

  it('single sentence still produces scores', () => {
    const scores = buildSentenceScores('Hello.');
    expect(scores.length).toBe(1);
    expect(typeof scores[0].constructScores).toBe('object');
  });
});
