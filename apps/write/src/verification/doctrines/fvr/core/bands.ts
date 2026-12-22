export type FvrBandKey = 'HIGH_EFFICIENCY' | 'ACCEPTABLE' | 'INEFFICIENT' | 'REJECTION_LIKELY';
export type FvrBand = { key: FvrBandKey; min: number; max: number; label: string; behavioralMeaning: string; likelyReaderOutcome: string; doctrineExplanation: string; };
export const FVR_BANDS: FvrBand[] = [
  { key: 'HIGH_EFFICIENCY', min: 0.0, max: 0.50, label: 'High Efficiency', behavioralMeaning: 'Value significantly exceeds effort.', likelyReaderOutcome: 'Reader experiences low resistance and high willingness to continue.', doctrineExplanation: 'Communication is efficient because the exchange demands little and returns much.' },
  { key: 'ACCEPTABLE', min: 0.50, max: 1.00, label: 'Acceptable', behavioralMeaning: 'Effort is proportionate to value.', likelyReaderOutcome: 'Reader can justify continued attention or action.', doctrineExplanation: 'The message remains viable because cost and value are reasonably balanced.' },
  { key: 'INEFFICIENT', min: 1.00, max: 1.50, label: 'Inefficient', behavioralMeaning: 'Reader is asked to expend more than the message returns.', likelyReaderOutcome: 'Reader may hesitate, defer, or disengage.', doctrineExplanation: 'Friction is beginning to dominate the value exchange.' },
  { key: 'REJECTION_LIKELY', min: 1.50, max: 10.0, label: 'Rejection Likely', behavioralMeaning: 'Effort materially exceeds value.', likelyReaderOutcome: 'Reader is likely to reject or ignore the message.', doctrineExplanation: 'The message overcharges the reader in time, effort, risk, or cognition.' },
];
