export type OgcBandKey =
  | 'INERT'
  | 'WEAK_PULL'
  | 'MODERATE_PULL'
  | 'STRONG_PULL'
  | 'HIGH_GRAVITY';

export type OgcBand = {
  key: OgcBandKey;
  min: number;
  max: number;
  label: string;
  behavioralMeaning: string;
  likelyReaderOutcome: string;
  doctrineExplanation: string;
};

export const OGC_BANDS: OgcBand[] = [
  { key: 'INERT', min: 0.00, max: 0.20, label: 'Inert', behavioralMeaning: 'No meaningful pull toward action exists.', likelyReaderOutcome: 'Reader understands but does not move.', doctrineExplanation: 'The message provides insufficient visible outcome, consequence, timing, or action path to create motion.' },
  { key: 'WEAK_PULL', min: 0.20, max: 0.40, label: 'Weak Pull', behavioralMeaning: 'Action is possible but structurally easy to ignore.', likelyReaderOutcome: 'Reader may defer without perceived cost.', doctrineExplanation: 'Some action logic exists, but outcome and movement remain underpowered.' },
  { key: 'MODERATE_PULL', min: 0.40, max: 0.60, label: 'Moderate Pull', behavioralMeaning: 'Some momentum exists, but action still requires reader self-initiation.', likelyReaderOutcome: 'Reader may act if already motivated.', doctrineExplanation: 'The message creates partial gravity but does not yet make movement feel inevitable or natural.' },
  { key: 'STRONG_PULL', min: 0.60, max: 0.80, label: 'Strong Pull', behavioralMeaning: 'Action feels logical and increasingly timely.', likelyReaderOutcome: 'Reader perceives clear reason to move.', doctrineExplanation: 'Outcome is visible, path is manageable, and the action dynamic is structurally persuasive.' },
  { key: 'HIGH_GRAVITY', min: 0.80, max: 1.00, label: 'High Gravity', behavioralMeaning: 'Action feels natural, timely, and well-supported.', likelyReaderOutcome: 'Reader moves with minimal resistance.', doctrineExplanation: 'The message creates credible momentum through visible outcome, strong fit, clear action, and meaningful consequence.' },
];
