export type ILSBandId = 'MINIMAL_LOAD' | 'LOW_LOAD' | 'MODERATE_LOAD' | 'HIGH_LOAD' | 'CRITICAL_LOAD';

export interface ILSBand {
  id: ILSBandId;
  min: number;
  max: number;
  label: string;
  behavioralMeaning: string;
  likelyReaderOutcome: string;
  doctrineExplanation: string;
}

export const ILS_BANDS: ILSBand[] = [
  {
    id: 'MINIMAL_LOAD',
    min: 0,
    max: 0.2,
    label: 'Minimal Load',
    behavioralMeaning: 'Reader can process intent without interpretive strain.',
    likelyReaderOutcome: 'Fast comprehension and high response confidence.',
    doctrineExplanation: 'Context, ask, value, and timing are coherent and actionable.',
  },
  {
    id: 'LOW_LOAD',
    min: 0.2,
    max: 0.4,
    label: 'Low Load',
    behavioralMeaning: 'Small repairs needed but meaning is mostly recoverable.',
    likelyReaderOutcome: 'Reader proceeds with minor hesitation.',
    doctrineExplanation: 'One or two doctrinal dimensions require sharpening.',
  },
  {
    id: 'MODERATE_LOAD',
    min: 0.4,
    max: 0.6,
    label: 'Moderate Load',
    behavioralMeaning: 'Interpretation burden competes with intended message.',
    likelyReaderOutcome: 'Delayed action, clarification requests, or soft drop-off.',
    doctrineExplanation: 'Multiple doctrine variables show unresolved ambiguity.',
  },
  {
    id: 'HIGH_LOAD',
    min: 0.6,
    max: 0.8,
    label: 'High Load',
    behavioralMeaning: 'Reader must infer missing structure and logic.',
    likelyReaderOutcome: 'Non-response or inaccurate response becomes likely.',
    doctrineExplanation: 'Core doctrine dimensions are materially misaligned.',
  },
  {
    id: 'CRITICAL_LOAD',
    min: 0.8,
    max: 1,
    label: 'Critical Load',
    behavioralMeaning: 'Communication is interpretively unstable.',
    likelyReaderOutcome: 'Conversation breakage and high reputational risk.',
    doctrineExplanation: 'Systemic doctrinal failures produce non-claimable communication.',
  },
];
