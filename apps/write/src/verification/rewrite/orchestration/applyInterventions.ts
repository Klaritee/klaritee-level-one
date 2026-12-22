import type { RewritePlan } from '../contracts/plans';
import { applyInsert } from '../interventions/applyInsert';
import { applyReplace } from '../interventions/applyReplace';
import { applyReorder } from '../interventions/applyReorder';
import { applyCompress } from '../interventions/applyCompress';
import { applyExpand } from '../interventions/applyExpand';
import { applyReframe } from '../interventions/applyReframe';
import { applyReduceAsk } from '../interventions/applyReduceAsk';
import { applySplit } from '../interventions/applySplit';
import { applyRemove } from '../interventions/applyRemove';
import { applyDelayAsk } from '../interventions/applyDelayAsk';

function segmentToSentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 0);
}

function joinSentences(sentences: string[]): string {
  return sentences.map(s => {
    const trimmed = s.trim();
    if (!trimmed) return '';
    if (/[.!?]$/.test(trimmed)) return trimmed;
    return trimmed + '.';
  }).filter(s => s.length > 0).join(' ');
}

export function applyInterventions(input: { text: string; plan: RewritePlan; }): string {
  if (input.plan.interventions.length === 0) return input.text;

  let sentences = segmentToSentences(input.text);

  for (const intervention of input.plan.interventions) {
    switch (intervention.type) {
      case 'INSERT': sentences = applyInsert(sentences, intervention.targetZone, intervention.purpose); break;
      case 'REPLACE': sentences = applyReplace(sentences, intervention.targetZone, intervention.purpose); break;
      case 'REORDER': sentences = applyReorder(sentences, intervention.targetZone, intervention.purpose); break;
      case 'COMPRESS': sentences = applyCompress(sentences, intervention.targetZone, intervention.purpose); break;
      case 'EXPAND': sentences = applyExpand(sentences, intervention.targetZone, intervention.purpose); break;
      case 'REFRAME': sentences = applyReframe(sentences, intervention.targetZone, intervention.purpose); break;
      case 'REDUCE_ASK': sentences = applyReduceAsk(sentences, intervention.targetZone, intervention.purpose); break;
      case 'SPLIT': sentences = applySplit(sentences); break;
      case 'REMOVE': sentences = applyRemove(sentences, intervention.targetZone, intervention.purpose); break;
      case 'DELAY_ASK': sentences = applyDelayAsk(sentences); break;
    }
  }

  return joinSentences(sentences);
}
