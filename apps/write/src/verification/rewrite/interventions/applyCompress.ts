export function applyCompress(sentences: string[], targetZone: string, purpose: string): string[] {
  const fillerPatterns = /^(hope you are doing well|hope this finds you well|just wanted to|thought i would|wanted to reach out|happy monday|good morning|quick hello)/i;
  const redundancyPatterns = /^(as i mentioned|like i said|again|to reiterate|as stated)/i;
  return sentences.filter(s => {
    const lower = s.toLowerCase().trim();
    if (fillerPatterns.test(lower)) return false;
    if (redundancyPatterns.test(lower)) return false;
    if (lower.length < 5) return false;
    return true;
  });
}
