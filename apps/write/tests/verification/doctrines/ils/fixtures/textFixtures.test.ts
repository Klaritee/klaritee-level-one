import { ILS_TEXT_FIXTURES } from '../../../../../src/focus/admin/ils-lab/fixtures';
import { runILSLab } from '../../../../../src/focus/admin/ils-lab/runILSLab';

describe('ILS text fixtures (doctrine-grounded)', () => {
  it('contains the required canonical fixture set', () => {
    const ids = ILS_TEXT_FIXTURES.map((f) => f.id);
    expect(ids).toEqual(expect.arrayContaining([
      'strong-relevance-low-burden',
      'generic-opener-high-rg',
      'context-omission-follow-up',
      'ambiguous-ask',
      'borrowed-metric-no-translation',
      'structural-ghost',
      'no-timing-signal',
      'category-specificity-fraud',
      'role-flattened-targeting',
      'self-focused-pitch',
    ]));
  });

  it('drives real engine output through lab runner', () => {
    const result = runILSLab({ fixtureId: 'generic-opener-high-rg' });
    expect(result.summary.ilsFinal).toBeGreaterThanOrEqual(0);
    expect(result.summary.band.label).toBeDefined();
    expect(result.rawPackets.doctrinePacket.doctrineId).toBe('ILS');
  });
});
