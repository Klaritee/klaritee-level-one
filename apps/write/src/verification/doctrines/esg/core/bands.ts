export type EsgBandKey =
  | 'GENERIC_EMOTION'
  | 'WEAK_SPECIFICITY'
  | 'MODERATE_SPECIFICITY'
  | 'HIGH_SPECIFICITY'
  | 'PRECISION_EMOTION';

export type EsgBand = {
  key: EsgBandKey;
  min: number;
  max: number;
  label: string;
  behavioralMeaning: string;
  likelyReaderOutcome: string;
  doctrineExplanation: string;
};

export const ESG_BANDS: EsgBand[] = [
  {
    key: 'GENERIC_EMOTION',
    min: 0.00,
    max: 0.20,
    label: 'Generic Emotion',
    behavioralMeaning: 'Emotion is present but empty.',
    likelyReaderOutcome: 'Tone registers as filler rather than relevance.',
    doctrineExplanation: 'Emotional language decorates the message but does not describe reality.',
  },
  {
    key: 'WEAK_SPECIFICITY',
    min: 0.20,
    max: 0.40,
    label: 'Weak Specificity',
    behavioralMeaning: 'Some alignment exists, but emotional framing remains broad.',
    likelyReaderOutcome: 'Emotion feels loosely applicable rather than situationally grounded.',
    doctrineExplanation: 'The message gestures toward emotional fit without fully earning it.',
  },
  {
    key: 'MODERATE_SPECIFICITY',
    min: 0.40,
    max: 0.60,
    label: 'Moderate Specificity',
    behavioralMeaning: 'Emotion is partially grounded but still carries reusable residue.',
    likelyReaderOutcome: 'Reader sees some reality mirroring but also some generic phrasing.',
    doctrineExplanation: 'The emotional layer is partly useful but not yet maximally precise.',
  },
  {
    key: 'HIGH_SPECIFICITY',
    min: 0.60,
    max: 0.80,
    label: 'High Specificity',
    behavioralMeaning: 'Emotion is tied to real context and mostly matches stakes.',
    likelyReaderOutcome: 'Reader experiences emotional legitimacy and psychological fit.',
    doctrineExplanation: 'The message uses emotion as a meaning-bearing signal rather than a decorative tone layer.',
  },
  {
    key: 'PRECISION_EMOTION',
    min: 0.80,
    max: 1.00,
    label: 'Precision Emotion',
    behavioralMeaning: 'Emotion carries meaning with high contextual and reader-specific precision.',
    likelyReaderOutcome: 'Reader feels accurately seen without synthetic or inflated tone.',
    doctrineExplanation: 'The emotional layer is situation-aligned, reader-aligned, non-synthetic, and structurally useful.',
  },
];
