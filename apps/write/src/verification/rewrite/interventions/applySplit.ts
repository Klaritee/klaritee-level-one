export function applySplit(sentences: string[]): string[] {
  const result: string[] = [];
  for (const s of sentences) {
    if (s.length > 120 && /\band\b|\bbut\b|\bwhile\b|\balso\b/i.test(s)) {
      const parts = s.split(/\b(and|but|while|also)\b/i).map(p => p.trim()).filter(p => p.length > 10 && !/^(and|but|while|also)$/i.test(p));
      if (parts.length >= 2) { result.push(...parts); continue; }
    }
    result.push(s);
  }
  return result;
}
