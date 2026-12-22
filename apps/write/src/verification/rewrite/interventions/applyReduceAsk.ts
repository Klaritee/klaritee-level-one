export function applyReduceAsk(sentences: string[], targetZone: string, purpose: string): string[] {
  const askTerms = /reply|approve|confirm|schedule|review|decide|submit|sign/i;
  return sentences.map(s => {
    if (!askTerms.test(s)) return s;
    return s.replace(/please review the entire.*$/i, 'Would a brief review work')
      .replace(/compile a report/gi, 'share your quick take')
      .replace(/schedule with multiple/gi, 'find 15 minutes')
      .replace(/coordinate across/gi, 'loop in')
      .replace(/gather your team/gi, 'check with your team');
  });
}
