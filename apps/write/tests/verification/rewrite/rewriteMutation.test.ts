import { applyInterventions } from '../../../src/verification/rewrite/orchestration/applyInterventions';
import { applyInsert } from '../../../src/verification/rewrite/interventions/applyInsert';
import { applyReplace } from '../../../src/verification/rewrite/interventions/applyReplace';
import { applyReorder } from '../../../src/verification/rewrite/interventions/applyReorder';
import { applyCompress } from '../../../src/verification/rewrite/interventions/applyCompress';
import { applyExpand } from '../../../src/verification/rewrite/interventions/applyExpand';
import { applyReframe } from '../../../src/verification/rewrite/interventions/applyReframe';
import { applyReduceAsk } from '../../../src/verification/rewrite/interventions/applyReduceAsk';
import { applySplit } from '../../../src/verification/rewrite/interventions/applySplit';
import { applyRemove } from '../../../src/verification/rewrite/interventions/applyRemove';
import { applyDelayAsk } from '../../../src/verification/rewrite/interventions/applyDelayAsk';
import type { RewritePlan } from '../../../src/verification/rewrite/contracts/plans';

const basePlan: RewritePlan = { primaryFailureDomain: 'ILS', primaryFailureAxis: 'general', secondaryDomains: [], sentenceTargets: [], rewriteIntensity: 'moderate', preserveSignals: [], riskFlags: [], interventions: [], preserve: [], tradeoffRisks: [], expectedDeltas: {} };

describe('Text Mutation Engine', () => {
  it('applyInterventions returns DIFFERENT text when plan has interventions', () => {
    const text = 'Hope you are doing well. Let me know if you want to connect.';
    const plan: RewritePlan = { ...basePlan, interventions: [{ type: 'INSERT', targetZone: 'opening', purpose: 'reader_specific_relevance_opener', reasonCode: 'ILS_HIGH_RELEVANCE_GAP' }] };
    const result = applyInterventions({ text, plan });
    expect(result).not.toBe(text);
    expect(result.length).toBeGreaterThan(text.length);
  });

  it('applyInterventions returns SAME text when plan has no interventions', () => {
    const text = 'This is fine as is.';
    const result = applyInterventions({ text, plan: basePlan });
    expect(result).toBe(text);
  });

  it('INSERT adds content at target zone', () => {
    const sentences = ['First sentence', 'Second sentence'];
    const result = applyInsert(sentences, 'opening', 'reader_specific_relevance_opener');
    expect(result.length).toBe(3);
    expect(result[0]).toContain('current situation');
  });

  it('REPLACE swaps targeted content', () => {
    const sentences = ['Hope you are doing well', 'Let me know if you want to connect'];
    const result = applyReplace(sentences, 'generic_emotional_phrase', 'context_linked_emotional_statement');
    expect(result[0]).toContain('navigating');
  });

  it('REORDER moves ask after value', () => {
    const sentences = ['Please approve this now', 'This will resolve your staging issue'];
    const result = applyReorder(sentences, 'ask_block', 'move_ask_after_value');
    expect(result[result.length - 1]).toContain('approve');
  });

  it('COMPRESS removes filler', () => {
    const sentences = ['Hope you are doing well', 'The fix resolves your issue', 'Just wanted to share this'];
    const result = applyCompress(sentences, 'dense_or_ambiguous_block', 'reduce_interpretation_burden');
    expect(result.length).toBeLessThan(sentences.length);
    expect(result.some(s => s.includes('resolves'))).toBe(true);
  });

  it('EXPAND adds missing context', () => {
    const sentences = ['First', 'Second'];
    const result = applyExpand(sentences, 'after_opening', 'context_bridge');
    expect(result.length).toBe(3);
  });

  it('REFRAME changes posture', () => {
    const sentences = ['You should approve this immediately'];
    const result = applyReframe(sentences, 'reader_reference', 'actor_responsibility_framing');
    expect(result[0]).not.toContain('should');
  });

  it('REDUCE_ASK lowers burden', () => {
    const sentences = ['Please review the entire document and compile a report'];
    const result = applyReduceAsk(sentences, 'cta', 'lower_effort_request');
    expect(result[0]).not.toContain('entire');
  });

  it('SPLIT breaks long sentences', () => {
    const sentences = ['This is the first part and this is the second part but this continues further and there is even more to say about this topic'];
    const result = applySplit(sentences);
    expect(result.length).toBeGreaterThan(1);
  });

  it('REMOVE deletes filler', () => {
    const sentences = ['Hope you are doing well', 'The fix is ready'];
    const result = applyRemove(sentences, 'polished_filler', 'remove_emotional_perfume');
    expect(result.length).toBe(1);
    expect(result[0]).toContain('fix');
  });

  it('DELAY_ASK moves CTA to end', () => {
    const sentences = ['Please reply to confirm', 'Here is the value', 'More context'];
    const result = applyDelayAsk(sentences);
    expect(result[result.length - 1]).toContain('reply');
  });

  it('deterministic: same input + plan produces same output', () => {
    const text = 'Hope you are doing well. Let me know.';
    const plan: RewritePlan = { ...basePlan, interventions: [{ type: 'COMPRESS', targetZone: 'dense_or_ambiguous_block', purpose: 'reduce_interpretation_burden', reasonCode: 'FVR_HIGH_COGNITIVE_FRICTION' }] };
    const r1 = applyInterventions({ text, plan });
    const r2 = applyInterventions({ text, plan });
    expect(r1).toBe(r2);
  });
});
