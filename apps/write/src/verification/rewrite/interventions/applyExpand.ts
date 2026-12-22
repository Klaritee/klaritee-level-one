export function applyExpand(sentences: string[], targetZone: string, purpose: string): string[] {
  const result = [...sentences];
  const expansions: Record<string, string> = {
    'context_bridge': 'This connects to the work your team has been doing on this front',
    'situational_specificity': 'Specifically for your situation, the relevant factor is the timeline and resource constraint you mentioned',
    'reader_fit_value': 'For your role and current priorities, this translates to a direct reduction in the bottleneck',
  };
  const text = expansions[purpose] ?? `This provides additional ${purpose.replace(/_/g, ' ')}`;
  const idx = targetZone === 'after_opening' ? 1 : targetZone === 'reader_context' ? Math.min(2, result.length) : Math.floor(result.length / 2);
  result.splice(Math.min(idx, result.length), 0, text);
  return result;
}
