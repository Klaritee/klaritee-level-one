export type MteBandKey = 'FAILURE' | 'DEGRADED' | 'STABLE' | 'HIGH_INTEGRITY_TRANSFER';
export type MteBand = { key: MteBandKey; min: number; max: number; label: string; behavioralMeaning: string; likelyReaderOutcome: string; doctrineExplanation: string; };
export const MTE_BANDS: MteBand[] = [
  { key: 'FAILURE', min: 0.0, max: 0.40, label: 'Failure', behavioralMeaning: 'Meaning does not survive transmission intact.', likelyReaderOutcome: 'Reader receives noise, distortion, or collapse.', doctrineExplanation: 'Transfer is too weak to sustain functional meaning.' },
  { key: 'DEGRADED', min: 0.40, max: 0.60, label: 'Degraded', behavioralMeaning: 'Meaning partially survives but is materially weakened.', likelyReaderOutcome: 'Reader gets some signal, but with friction or distortion.', doctrineExplanation: 'The message transfers meaning imperfectly across the chain.' },
  { key: 'STABLE', min: 0.60, max: 0.80, label: 'Stable', behavioralMeaning: 'Meaning survives with acceptable integrity.', likelyReaderOutcome: 'Reader receives a coherent and usable message.', doctrineExplanation: 'The chain is holding and transfer remains viable.' },
  { key: 'HIGH_INTEGRITY_TRANSFER', min: 0.80, max: 1.0, label: 'High Integrity Transfer', behavioralMeaning: 'Meaning arrives intact and survives contact with the reader.', likelyReaderOutcome: 'Reader receives strong, coherent, fair, and actionable meaning.', doctrineExplanation: 'The deterministic stack is transferring meaning at high integrity.' },
];
