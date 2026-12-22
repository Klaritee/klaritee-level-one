/**
 * Builds per-sentence construct scores by analyzing signal presence in each sentence.
 * Rule-based, deterministic, inspectable.
 */
type SentenceScore = { index: number; text: string; constructScores: Partial<Record<string, number>>; };

const CONSTRUCT_SIGNALS: Record<string, { positive: RegExp; negative: RegExp }> = {
  ILS: { positive: /your (situation|context|role|team|blocker|constraint|deadline|pipeline)/i, negative: /hope you are|just wanted|let me know/i },
  RTI: { positive: /value|benefit|save|reduce|improve|attached|here is|resource/i, negative: /approve|confirm|schedule|reply|submit/i },
  CTS: { positive: /following up|as discussed|per our|building on|since our|last (week|time)/i, negative: /hope you are|just checking|touch base/i },
  ESG: { positive: /concerned|understand|pressure|navigating|important to you/i, negative: /hope you are doing well|wonderful|fantastic|excited/i },
  OGC: { positive: /resolve|fix|unblock|outcome|next step|reply approve|save|this will/i, negative: /let me know|whenever|no rush|maybe/i },
  RPI: { positive: /your role|your team|your responsibility|your authority|your decision/i, negative: /companies like yours|leaders like you|prospect|lead|pipeline/i },
  NTI: { positive: /however|the (problem|risk|gap|issue|challenge)|at stake|if we delay/i, negative: /hope|fyi|no action needed|whenever you get a chance/i },
  FVR: { positive: /just reply|one step|quick|simple|brief/i, negative: /review the entire|compile a report|coordinate across|multiple steps/i },
};

export function buildSentenceScores(text: string): SentenceScore[] {
  const sentences = text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 0);
  return sentences.map((s, index) => {
    const constructScores: Partial<Record<string, number>> = {};
    for (const [construct, signals] of Object.entries(CONSTRUCT_SIGNALS)) {
      const posMatch = signals.positive.test(s);
      const negMatch = signals.negative.test(s);
      if (posMatch && !negMatch) constructScores[construct] = 0.70;
      else if (posMatch && negMatch) constructScores[construct] = 0.40;
      else if (negMatch) constructScores[construct] = 0.15;
      else constructScores[construct] = 0.35;
    }
    return { index, text: s, constructScores };
  });
}
