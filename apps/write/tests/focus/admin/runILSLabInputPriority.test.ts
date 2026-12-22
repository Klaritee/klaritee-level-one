import { runILSEngine } from '../../../src/verification/doctrines/ils/engine/runILSEngine';
import { ADMIN_FIXTURE_INPUTS } from '../../../src/focus/admin/ils-lab/fixtures';
import { runILSLab } from '../../../src/focus/admin/ils-lab/runILSLab';
import { extractILSInputFromText } from '../../../src/focus/admin/ils-lab/textToILSInput';

describe('runILSLab input source-of-truth', () => {
  it('uses submitted text over fixture input when text is present', () => {
    const text = 'Following up on your launch blocker today — please confirm by EOD so I can send the rollout plan.';

    const result = runILSLab({ text, fixtureId: 'ambiguous-ask' });
    const expected = runILSEngine(extractILSInputFromText(text).contract);

    expect(result.summary.ilsFinal).toBeCloseTo(expected.doctrinePacket.ilsFinal, 10);
    expect(result.summary.band.id).toBe(expected.doctrinePacket.band.id);
  });

  it('uses fixture input as fallback only when submitted text is empty', () => {
    const fixtureId = 'strong-relevance-low-burden';
    const result = runILSLab({ text: '   ', fixtureId });
    const expected = runILSEngine(ADMIN_FIXTURE_INPUTS[fixtureId]!);

    expect(result.summary.ilsFinal).toBeCloseTo(expected.doctrinePacket.ilsFinal, 10);
    expect(result.inputPanel.fixtureId).toBe(fixtureId);
  });
});
