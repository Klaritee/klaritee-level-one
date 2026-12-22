/**
 * Release test for the presentation gate: every finding-family span the
 * engine emits must reproduce its excerpt exactly from sourceInput, which is
 * the condition the Findings panel uses to highlight it.
 */
import { handleWriteAnalyze } from '../../src/application/handleWriteAnalyze';
import type { WriteAnalyzeResult } from '../../src/application/handleWriteAnalyze';
import { DETERMINISM_FIXTURES } from './determinismFixtures';

describe('finding-family spans reproduce from character offsets', () => {
  it.each(DETERMINISM_FIXTURES.map((f) => [f.id, f.text]))('%s', (_id, text) => {
    const result = handleWriteAnalyze(text);
    if (!result.success || result.claimability !== 'CLAIMABLE') return;
    const { data } = result as WriteAnalyzeResult;
    for (const hop of data.chain) {
      for (const a of hop.result.findingFamilyAttributions ?? []) {
        expect(data.sourceInput.slice(a.span.charStart, a.span.charEnd)).toBe(a.span.excerpt);
      }
    }
  });
});
