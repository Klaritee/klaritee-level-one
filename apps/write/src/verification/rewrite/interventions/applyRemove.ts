export function applyRemove(sentences: string[], targetZone: string, purpose: string): string[] {
  const patterns: Record<string, RegExp> = {
    'remove_emotional_perfume': /^(hope you are|hope this|just wanted to|wishing you|happy|wonderful)/i,
    'single_primary_ask': /let me know|feel free|whenever you/i,
  };
  const pattern = patterns[purpose];
  if (!pattern) return sentences;
  const askTerms = /reply|approve|confirm|schedule|review|decide/i;
  let removedSecondary = false;
  return sentences.filter(s => {
    if (pattern.test(s.trim())) {
      if (purpose === 'single_primary_ask') {
        if (!removedSecondary && !askTerms.test(s)) return true;
        if (removedSecondary) { return false; }
        removedSecondary = true; return true;
      }
      return false;
    }
    return true;
  });
}
