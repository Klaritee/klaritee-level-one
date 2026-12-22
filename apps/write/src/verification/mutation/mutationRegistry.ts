import type { MutationDescriptor } from './mutationDescriptor.js';

export const MUTATION_REGISTRY: MutationDescriptor[] = [
  {
    mutationId: 'MUT_001',
    mutationType: 'REMOVE_CONTEXT_CARRYOVER',
    family: 'CONTEXT',
    label: 'Remove Context Carryover',
    description: 'Removes contextual continuity anchors',
    targetPattern: 'following up',
    replacementText: '',
    expectedEffects: [
      { doctrine: 'CTS', variable: 'CC', expectedEvidenceState: 'ABSENT_EXPECTED' },
      { doctrine: 'ILS', variable: 'CO', expectedEvidenceState: 'PRESENT' },
    ],
  },
  {
    mutationId: 'MUT_002',
    mutationType: 'MOVE_ASK_EARLIER',
    family: 'SEQUENCE',
    label: 'Move Ask Earlier',
    description: 'Moves ask before value',
    targetPattern: 'Would you',
    replacementText: 'Would you',
    expectedEffects: [
      { doctrine: 'RTI', variable: 'VBA', expectedEvidenceState: 'ABSENT_EXPECTED' },
    ],
  },
  {
    mutationId: 'MUT_003',
    mutationType: 'ADD_SYNTHETIC_WARMTH',
    family: 'EMOTION',
    label: 'Inject Synthetic Warmth',
    description: 'Adds generic emotional phrases',
    appendText: 'Really excited to connect!',
    expectedEffects: [
      { doctrine: 'ESG', variable: 'GE', expectedEvidenceState: 'PRESENT' },
    ],
  },
  {
    mutationId: 'MUT_004',
    mutationType: 'ADD_MULTI_ASK',
    family: 'FRICTION',
    label: 'Inject Multi-Ask',
    description: 'Adds additional asks',
    appendText: 'Also feel free to review the doc and reply back.',
    expectedEffects: [
      { doctrine: 'RTI', variable: 'AD', expectedEvidenceState: 'PRESENT' },
    ],
  },
  {
    mutationId: 'MUT_005',
    mutationType: 'REPLACE_SPECIFIC_WITH_GENERIC',
    family: 'POSITIONING',
    label: 'Flatten Specificity',
    description: 'Replaces specificity with generic language',
    targetPattern: 'your team',
    replacementText: 'teams like yours',
    expectedEffects: [
      { doctrine: 'RPI', variable: 'FL', expectedEvidenceState: 'PRESENT' },
    ],
  },
];
