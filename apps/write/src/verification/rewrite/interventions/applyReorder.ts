export function applyReorder(sentences: string[], targetZone: string, purpose: string): string[] {
  const result = [...sentences];
  if (purpose === 'move_ask_after_value' && result.length >= 2) {
    const askTerms = /reply|approve|confirm|schedule|review|decide|submit|sign|let me know/i;
    const valueTerms = /resolve|fix|save|reduce|improve|unblock|outcome|benefit/i;
    const askIdx = result.findIndex(s => askTerms.test(s));
    const valueIdx = result.findIndex(s => valueTerms.test(s));
    if (askIdx >= 0 && valueIdx >= 0 && askIdx < valueIdx) {
      const ask = result.splice(askIdx, 1)[0];
      result.splice(result.length, 0, ask);
    }
  }
  return result;
}
