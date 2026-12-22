export function applyInsert(sentences: string[], targetZone: string, purpose: string): string[] {
  const result = [...sentences];
  const insertions: Record<string, string> = {
    'reader_specific_relevance_opener': 'Given your current situation and the challenges your team faces',
    'context_bridge': 'Building on our prior discussion about this',
    'usable_insight_before_request': 'The key finding here is that this directly addresses your core need',
    'outcome_sentence': 'The concrete outcome of this is a measurable improvement in your workflow',
    'problem_or_opportunity_sentence': 'The challenge right now is that this gap is affecting your timeline',
    'decision_or_resolution_path': 'The clear next step to resolve this is straightforward',
    'reader_fit_value': 'This is specifically relevant to your role and current priorities',
    'clarify_concrete_improvement': 'Specifically, this would reduce your team\'s workload by addressing the bottleneck directly',
    'prior_event_reference': 'Following up on what we discussed last time',
  };
  const text = insertions[purpose] ?? `[${purpose}]`;
  switch (targetZone) {
    case 'opening': result.unshift(text); break;
    case 'after_opening': result.splice(1, 0, text); break;
    case 'before_cta': result.splice(Math.max(0, result.length - 1), 0, text); break;
    case 'middle_or_transition': result.splice(Math.floor(result.length / 2), 0, text); break;
    case 'late_message': result.splice(Math.max(0, result.length - 1), 0, text); break;
    case 'value_block': result.splice(Math.min(2, result.length), 0, text); break;
    case 'opening_or_second_sentence': result.splice(Math.min(1, result.length), 0, text); break;
    default: result.push(text); break;
  }
  return result;
}
