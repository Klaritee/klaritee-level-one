export function applyReframe(sentences: string[], targetZone: string, purpose: string): string[] {
  const result = [...sentences];
  if (purpose === 'actor_responsibility_framing' && result.length > 0) {
    result[0] = result[0].replace(/you (should|need to|must|have to)/gi, 'for your consideration,').replace(/as a (prospect|lead|buyer|customer)/gi, 'in your role');
  }
  return result;
}
