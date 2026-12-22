// Continuity bands are machine-readable doctrine outputs.

export type CtsBandKey =
  | 'SEAMLESS_CONTINUITY'
  | 'STRONG_CONTINUITY'
  | 'PARTIAL_CONTINUITY'
  | 'WEAK_CONTINUITY'
  | 'BROKEN_CONTINUITY';

export type CtsBand = {
  key: CtsBandKey;
  min: number;
  max: number;
  label: string;
  behavioralMeaning: string;
  likelyReaderOutcome: string;
  doctrineExplanation: string;
};

export const CTS_BANDS: CtsBand[] = [
  {
    key: 'SEAMLESS_CONTINUITY',
    min: 0.80,
    max: 1.0,
    label: 'Seamless Continuity',
    behavioralMeaning: 'The message continues reality without reader reconstruction.',
    likelyReaderOutcome: 'Immediate contextual recognition and stable forward motion.',
    doctrineExplanation: 'Thread state is preserved; the message inherits and advances shared reality.',
  },
  {
    key: 'STRONG_CONTINUITY',
    min: 0.60,
    max: 0.80,
    label: 'Strong Continuity',
    behavioralMeaning: 'The message preserves most context with minor reconstruction cost.',
    likelyReaderOutcome: 'Fast re-entry and preserved trust in progression.',
    doctrineExplanation: 'Continuity is mostly intact with limited contextual slippage.',
  },
  {
    key: 'PARTIAL_CONTINUITY',
    min: 0.40,
    max: 0.60,
    label: 'Partial Continuity',
    behavioralMeaning: 'The message continues some reality but drops meaningful context.',
    likelyReaderOutcome: 'Noticeable reconstruction effort before progression resumes.',
    doctrineExplanation: 'Continuity exists but is incomplete, forcing reader-side repair.',
  },
  {
    key: 'WEAK_CONTINUITY',
    min: 0.20,
    max: 0.40,
    label: 'Weak Continuity',
    behavioralMeaning: 'The message only loosely attaches to prior reality.',
    likelyReaderOutcome: 'Reduced momentum, weakened decision carryover, contextual drag.',
    doctrineExplanation: 'The message gestures toward continuity but fails to carry enough forward.',
  },
  {
    key: 'BROKEN_CONTINUITY',
    min: 0.0,
    max: 0.20,
    label: 'Broken Continuity',
    behavioralMeaning: 'The message resets or ignores prior state.',
    likelyReaderOutcome: 'Reader must reconstruct or abandon thread state.',
    doctrineExplanation: 'The continuity chain is broken; message behaves as if prior reality is disposable.',
  },
];
