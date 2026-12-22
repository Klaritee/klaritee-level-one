export function applyDelayAsk(sentences: string[]): string[] {
  const askTerms = /reply|approve|confirm|schedule|review|decide|submit|sign|let me know/i;
  const result = [...sentences];
  const askIdx = result.findIndex(s => askTerms.test(s));
  if (askIdx >= 0 && askIdx < result.length - 1) {
    const ask = result.splice(askIdx, 1)[0];
    result.push(ask);
  }
  return result;
}
