import { RTI_DOCTRINE_ID, RTI_DOCTRINE_VERSION } from './constants';

export const RTI_DOCTRINE_DEFINITION = {
  doctrineId: RTI_DOCTRINE_ID,
  doctrineVersion: RTI_DOCTRINE_VERSION,
  name: 'Reciprocity Tension Index',
  description: 'Measures the balance of reciprocity in communication exchanges — whether the message creates fair value exchange or applies extractive pressure.',
  variables: ['VBA', 'RR', 'AP', 'LFM', 'AR', 'AD', 'EP', 'OF', 'PV'],
  derivedVariables: ['RTIBase', 'RTIFinal', 'RFT', 'RMI', 'RD', 'ReciprocityCapacity', 'AskWeight', 'ExchangeSupport'],
  bands: [
    { id: 'extractive', min: 0.00, max: 0.20, label: 'Extractive' },
    { id: 'imbalanced', min: 0.20, max: 0.40, label: 'Imbalanced' },
    { id: 'neutral_exchange', min: 0.40, max: 0.60, label: 'Neutral Exchange' },
    { id: 'reciprocal', min: 0.60, max: 0.80, label: 'Reciprocal' },
    { id: 'high_reciprocity_tension', min: 0.80, max: 1.00, label: 'High Reciprocity' },
  ],
  upstreamDoctrine: 'ILS',
  downstreamDoctrine: 'CTS',
} as const;
