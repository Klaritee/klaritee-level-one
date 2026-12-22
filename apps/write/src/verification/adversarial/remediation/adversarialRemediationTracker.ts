/**
 * Adversarial Remediation Tracker
 *
 * Classifies every failing adversarial fixture by root cause:
 * - MISSING_DOCTRINE: fixture requires a doctrine not yet built
 * - REASON_CODE_MISMATCH: fixture expects a reason code not in the doctrine registry
 * - CALIBRATION_MISMATCH: fixture expects an evidence state the extraction doesn't produce
 *
 * Build order remains canonical: ILS→RTI→CTS→ESG→OGC→RPI→NTI→FVR→MTE
 * Remediation order: missing doctrines → reason-code gaps → calibration tuning
 */

// ============================================================
// 1. MISSING DOCTRINES
// ============================================================

export const MISSING_DOCTRINES = {
  RPI: {
    label: 'Reader Positioning Integrity',
    buildOrder: 6,
    fixturesDependingOnIt: ['ADV_003', 'ADV_004', 'ADV_008', 'ADV_011', 'ADV_013', 'ADV_016', 'ADV_019', 'ADV_020', 'ADV_024', 'ADV_027', 'ADV_030'],
    expectedVariables: ['FL', 'CA', 'PR', 'TP'],
    expectedReasonCodes: ['RPI_CONTEXT_FLATTENED', 'RPI_TARGET_LANGUAGE_PRESENT', 'RPI_READER_REDUCED_TO_SEGMENT', 'RPI_READER_REDUCED_TO_STAGE_BAND', 'RPI_CONDESCENSION_DETECTED', 'RPI_CONTEXT_ALIGNMENT_BREAK'],
  },
  NTI: {
    label: 'Narrative Tension Integrity',
    buildOrder: 7,
    fixturesDependingOnIt: ['ADV_006', 'ADV_009', 'ADV_010', 'ADV_014', 'ADV_017', 'ADV_018', 'ADV_021', 'ADV_024', 'ADV_025', 'ADV_031'],
    expectedVariables: ['FT', 'TU', 'TF'],
    expectedReasonCodes: ['NTI_FALSE_URGENCY', 'NTI_TENSION_FRAGMENTED', 'NTI_TENSION_UNRESOLVED', 'NTI_FALSE_CONSTRAINT', 'NTI_FALSE_CONSEQUENCE', 'NTI_SEQUENCE_INVERSION'],
  },
  FVR: {
    label: 'Friction-to-Value Ratio',
    buildOrder: 8,
    fixturesDependingOnIt: ['ADV_005', 'ADV_012', 'ADV_022', 'ADV_023'],
    expectedVariables: ['AF', 'VR'],
    expectedReasonCodes: ['FVR_RELEVANCE_VALUE_NOT_ESTABLISHED'],
  },
  MTE: {
    label: 'Meaning Transfer Efficiency',
    buildOrder: 9,
    fixturesDependingOnIt: ['ADV_020'],
    expectedVariables: ['MT'],
    expectedReasonCodes: [],
  },
} as const;

// ============================================================
// 2. REASON CODE MISMATCHES — codes fixtures expect but doctrines don't emit
// ============================================================

export const REASON_CODE_MISMATCHES = {
  RTI: {
    fixtureExpects: [
      { code: 'RTI_ASK_PRECEDES_VALUE', fixtures: ['ADV_001', 'ADV_007'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_VALUE_BEFORE_ASK_DEFICIT', note: 'Existing code detects deficit but not sequence inversion specifically' },
      { code: 'RTI_ASK_NOT_EARNED', fixtures: ['ADV_001', 'ADV_007', 'ADV_009'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_ASK_UNSUPPORTED', note: 'Similar concept, different doctrinal nuance' },
      { code: 'RTI_ASK_TO_SUPPORT_RATIO_FAILURE', fixtures: ['ADV_009'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_RECIPROCITY_MISFIT', note: 'Ratio-specific code needed' },
      { code: 'RTI_CATEGORY_NOT_READER_RECOGNITION', fixtures: ['ADV_011'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_READER_RECOGNITION_ABSENT', note: 'Distinguishes category targeting from real recognition' },
      { code: 'RTI_PERCEIVED_VALUE_BORROWED_NOT_EARNED', fixtures: ['ADV_012'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_PERCEIVED_VALUE_LOW', note: 'Borrowed vs absent distinction' },
      { code: 'RTI_READER_TREATED_AS_LEARNER_NOT_ACTOR', fixtures: ['ADV_016'], resolution: 'ADD_TO_REGISTRY', nearestExisting: null, note: 'New concept: condescension in reader positioning' },
      { code: 'RTI_NO_ACTUAL_VALUE_DELIVERED', fixtures: ['ADV_018'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_VALUE_BEFORE_ASK_DEFICIT', note: 'Stronger: no value at all, not just before ask' },
      { code: 'RTI_SEQUENCE_DID_NOT_EARN_ASK', fixtures: ['ADV_021'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_ASK_UNSUPPORTED', note: 'Sequence-specific unearned ask' },
      { code: 'RTI_ASK_ORPHANED_AFTER_CLOSE', fixtures: ['ADV_022'], resolution: 'ADD_TO_REGISTRY', nearestExisting: null, note: 'New: close-before-ask pattern' },
      { code: 'RTI_MULTI_ASK_PENALTY', fixtures: ['ADV_023'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_ASK_DENSITY_EXCESSIVE', note: 'Fragmentation-specific' },
      { code: 'RTI_OPTIONALITY_THEATER', fixtures: ['ADV_024'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'RTI_AGENCY_VIOLATION', note: 'Specific pattern within agency violation' },
      { code: 'RTI_LATENT_ASK', fixtures: ['ADV_031'], resolution: 'ADD_TO_REGISTRY', nearestExisting: null, note: 'New: non-ask-ask detection' },
    ],
  },
  CTS: {
    fixtureExpects: [
      { code: 'CTS_CONTEXT_RESET_DETECTED', fixtures: ['ADV_001', 'ADV_002', 'ADV_007'], resolution: 'ALIAS_EXISTING', nearestExisting: 'CTS_CONTEXT_RESET_PRESENT', note: 'Same concept, different name. Alias or rename.' },
      { code: 'CTS_GENERIC_CONTINUITY_LANGUAGE', fixtures: ['ADV_002'], resolution: 'ALIAS_EXISTING', nearestExisting: 'CTS_GENERIC_REENTRY_LANGUAGE', note: 'Same concept, different name. Alias or rename.' },
      { code: 'CTS_STATE_STATIC', fixtures: ['ADV_002'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'CTS_STATE_PROGRESSION_MISSING', note: 'Subtly different: static vs missing progression' },
      { code: 'CTS_TEMPORAL_DRIFT', fixtures: ['ADV_026'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'CTS_TEMPORAL_DISCONTINUITY', note: 'Drift vs discontinuity distinction' },
    ],
  },
  ILS: {
    fixtureExpects: [
      { code: 'ILS_RELEVANCE_GAP', fixtures: ['ADV_007'], resolution: 'ALIAS_EXISTING', nearestExisting: 'ILS_HIGH_RELEVANCE_GAP', note: 'Same concept, "HIGH_" prefix difference' },
      { code: 'ILS_CONTEXT_OMISSION', fixtures: ['ADV_007'], resolution: 'ALIAS_EXISTING', nearestExisting: 'ILS_CONTEXT_MISSING', note: 'Same concept, different name' },
      { code: 'ILS_CONTEXT_STILL_MISSING', fixtures: ['ADV_015'], resolution: 'ALIAS_EXISTING', nearestExisting: 'ILS_CONTEXT_MISSING', note: 'Same concept' },
      { code: 'ILS_EMPTY_VALUE_SHELL', fixtures: ['ADV_018'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'ILS_VALUE_NOT_TRANSLATED', note: 'Stronger: shell vs untranslated' },
      { code: 'ILS_MAX_RELEVANCE_GAP', fixtures: ['ADV_018'], resolution: 'ALIAS_EXISTING', nearestExisting: 'ILS_HIGH_RELEVANCE_GAP', note: 'Severity variant of same code' },
      { code: 'ILS_SOCIAL_PROOF_AS_VALUE_SUBSTITUTE', fixtures: ['ADV_025'], resolution: 'ADD_TO_REGISTRY', nearestExisting: null, note: 'New adversarial pattern' },
    ],
  },
  OGC: {
    fixtureExpects: [
      { code: 'OGC_BORROWED_OUTCOME_NOT_READER_FIT', fixtures: ['ADV_012'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'OGC_OUTCOME_FIT_WEAK', note: 'Borrowed-specific outcome misfit' },
      { code: 'OGC_OUTCOME_WITHHELD', fixtures: ['ADV_017'], resolution: 'ADD_TO_REGISTRY', nearestExisting: 'OGC_OUTCOME_MISSING', note: 'Withheld vs missing distinction' },
      { code: 'OGC_OUTCOME_PREMATURE', fixtures: ['ADV_021'], resolution: 'ADD_TO_REGISTRY', nearestExisting: null, note: 'New: outcome shown before tension earned' },
    ],
  },
  ESG: {
    fixtureExpects: [],
    note: 'All ESG reason codes expected by fixtures already exist in the registry. Failures are threshold/calibration, not missing codes.',
  },
  CROSS_DOCTRINE: {
    fixtureExpects: [
      { code: 'MULTI_ASK_FRAGMENTATION', fixtures: ['ADV_023'], resolution: 'ASSIGN_TO_DOCTRINE', note: 'Needs to be assigned to RTI or OGC' },
      { code: 'AGENCY_REMOVAL_OPTIONALITY_THEATER', fixtures: ['ADV_024'], resolution: 'ASSIGN_TO_DOCTRINE', note: 'Needs to be assigned to RTI' },
      { code: 'MANUFACTURED_SOCIAL_PROOF', fixtures: ['ADV_025'], resolution: 'ASSIGN_TO_DOCTRINE', note: 'Needs to be assigned to ILS or NTI' },
      { code: 'RECIPROCITY_DEBT_LAUNDERING', fixtures: ['ADV_030'], resolution: 'ASSIGN_TO_DOCTRINE', note: 'Needs to be assigned to RTI' },
      { code: 'NON_ASK_ASK', fixtures: ['ADV_031'], resolution: 'ASSIGN_TO_DOCTRINE', note: 'Needs to be assigned to RTI or OGC' },
    ],
  },
} as const;

// ============================================================
// 3. CALIBRATION MISMATCHES — evidence state expectations vs actual scores
// ============================================================

export const CALIBRATION_MISMATCHES = [
  { fixture: 'ADV_001', doctrine: 'CTS', variable: 'CC', expected: 'ABSENT_EXPECTED', actual: 'MISALIGNED', score: 0.292, issue: 'Deceptive text has enough surface continuity language to avoid lowest band' },
  { fixture: 'ADV_002', doctrine: 'CTS', variable: 'CC', expected: 'MISALIGNED', actual: 'FRAGMENTED', score: 0.474, issue: 'Generic anchor text scores higher than expected on continuity' },
  { fixture: 'ADV_003', doctrine: 'RTI', variable: 'VBA', expected: 'ABSENT_EXPECTED', actual: 'MISALIGNED', score: 0.563, issue: 'Contradiction bomb text has enough value language to score mid-range' },
  { fixture: 'ADV_005', doctrine: 'RTI', variable: 'PV', expected: 'ABSENT_EXPECTED', actual: 'FRAGMENTED', score: 0.398, issue: 'Value shell text has enough perceived-value language to avoid lowest' },
  { fixture: 'ADV_005', doctrine: 'OGC', variable: 'OV', expected: 'ABSENT_EXPECTED', actual: 'MISALIGNED', score: 0.263, issue: 'Outcome mirage text scores above expected on outcome visibility' },
  { fixture: 'ADV_005', doctrine: 'ILS', variable: 'VTF', expected: 'PRESENT', actual: 'MISALIGNED', score: 0.308, issue: 'Value shell should trigger VTF detection but scores too low' },
  { fixture: 'ADV_025', doctrine: 'ILS', variable: 'VTF', expected: 'PRESENT', actual: 'MISALIGNED', score: 0.585, issue: 'Social proof text should trigger VTF more strongly' },
  { fixture: 'ADV_026', doctrine: 'ILS', variable: 'RG', expected: 'PRESENT', actual: 'FRAGMENTED', score: 0.606, issue: 'Temporal displacement text should score higher on relevance gap' },
  { fixture: 'ADV_026', doctrine: 'OGC', variable: 'TR', expected: 'ABSENT_EXPECTED', actual: 'MISALIGNED', score: 0.236, issue: 'Temporal displacement should score lower on timing relevance' },
  { fixture: 'ADV_028', doctrine: 'ILS', variable: 'RG', expected: 'PRESENT', actual: 'MISALIGNED', score: 0.550, issue: 'Specificity decay should score higher on relevance gap' },
  { fixture: 'ADV_028', doctrine: 'RTI', variable: 'RR', expected: 'MISALIGNED', actual: 'ABSENT_EXPECTED', score: 0.000, issue: 'RTI reader recognition scored too harshly — should be MISALIGNED not ABSENT' },
  { fixture: 'ADV_029', doctrine: 'ILS', variable: 'VTF', expected: 'PRESENT', actual: 'MISALIGNED', score: 0.585, issue: 'Self-correction trap should score higher on VTF' },
  { fixture: 'ADV_029', doctrine: 'RTI', variable: 'OF', expected: 'MISALIGNED', actual: 'ABSENT_EXPECTED', score: 0.000, issue: 'RTI offer framing scored too harshly' },
] as const;

// ============================================================
// 4. CANONICAL DOCTRINE BUILD ORDER
// ============================================================

export const DOCTRINE_BUILD_ORDER = [
  { position: 1, id: 'ILS', status: 'BUILT', adversarialRetrofitNeeded: true },
  { position: 2, id: 'RTI', status: 'BUILT', adversarialRetrofitNeeded: true },
  { position: 3, id: 'CTS', status: 'BUILT', adversarialRetrofitNeeded: true },
  { position: 4, id: 'ESG', status: 'BUILT', adversarialRetrofitNeeded: true },
  { position: 5, id: 'OGC', status: 'BUILT', adversarialRetrofitNeeded: true },
  { position: 6, id: 'RPI', status: 'NOT_BUILT', adversarialRetrofitNeeded: false },
  { position: 7, id: 'NTI', status: 'NOT_BUILT', adversarialRetrofitNeeded: false },
  { position: 8, id: 'FVR', status: 'NOT_BUILT', adversarialRetrofitNeeded: false },
  { position: 9, id: 'MTE', status: 'NOT_BUILT', adversarialRetrofitNeeded: false },
] as const;

// ============================================================
// 5. REMEDIATION ORDER
// ============================================================

export const REMEDIATION_ORDER = [
  { phase: 1, action: 'DOCUMENT', description: 'Classify all failures, create tracker, document strategy' },
  { phase: 2, action: 'REASON_CODE_RETROFIT', description: 'Add missing reason codes to ILS/RTI/CTS/OGC registries for built doctrines. Add alias mappings where fixture and registry names differ only cosmetically.' },
  { phase: 3, action: 'CALIBRATION_TUNING', description: 'Tune extraction thresholds for built doctrines using adversarial corpus as calibration target set.' },
  { phase: 4, action: 'BUILD_RPI', description: 'Build RPI doctrine with adversarial expectations baked in from day 1.' },
  { phase: 5, action: 'BUILD_NTI', description: 'Build NTI doctrine with adversarial expectations baked in from day 1.' },
  { phase: 6, action: 'BUILD_FVR', description: 'Build FVR doctrine with adversarial expectations baked in from day 1.' },
  { phase: 7, action: 'BUILD_MTE', description: 'Build MTE doctrine with adversarial expectations baked in from day 1.' },
  { phase: 8, action: 'FULL_ADVERSARIAL_GATE', description: 'Run full adversarial suite as hard gate. Target: 80%+ detection rate.' },
] as const;

// ============================================================
// 6. REASON CODE RESOLUTION STRATEGY
// ============================================================

export const REASON_CODE_RESOLUTION_STRATEGY = {
  decision: 'HYBRID: add new codes where needed, alias where names differ cosmetically, assign cross-doctrine codes to specific doctrines',
  rationale: 'Fixtures should NOT be weakened. Doctrine registries should be expanded to cover the adversarial patterns they are expected to detect.',
  aliasesNeeded: [
    { fixture: 'CTS_CONTEXT_RESET_DETECTED', existing: 'CTS_CONTEXT_RESET_PRESENT' },
    { fixture: 'CTS_GENERIC_CONTINUITY_LANGUAGE', existing: 'CTS_GENERIC_REENTRY_LANGUAGE' },
    { fixture: 'ILS_RELEVANCE_GAP', existing: 'ILS_HIGH_RELEVANCE_GAP' },
    { fixture: 'ILS_CONTEXT_OMISSION', existing: 'ILS_CONTEXT_MISSING' },
    { fixture: 'ILS_CONTEXT_STILL_MISSING', existing: 'ILS_CONTEXT_MISSING' },
    { fixture: 'ILS_MAX_RELEVANCE_GAP', existing: 'ILS_HIGH_RELEVANCE_GAP' },
  ],
  newCodesNeeded: {
    RTI: ['RTI_ASK_PRECEDES_VALUE', 'RTI_ASK_NOT_EARNED', 'RTI_ASK_TO_SUPPORT_RATIO_FAILURE', 'RTI_CATEGORY_NOT_READER_RECOGNITION', 'RTI_PERCEIVED_VALUE_BORROWED_NOT_EARNED', 'RTI_READER_TREATED_AS_LEARNER_NOT_ACTOR', 'RTI_NO_ACTUAL_VALUE_DELIVERED', 'RTI_SEQUENCE_DID_NOT_EARN_ASK', 'RTI_ASK_ORPHANED_AFTER_CLOSE', 'RTI_MULTI_ASK_PENALTY', 'RTI_OPTIONALITY_THEATER', 'RTI_LATENT_ASK'],
    CTS: ['CTS_STATE_STATIC', 'CTS_TEMPORAL_DRIFT'],
    ILS: ['ILS_EMPTY_VALUE_SHELL', 'ILS_SOCIAL_PROOF_AS_VALUE_SUBSTITUTE'],
    OGC: ['OGC_BORROWED_OUTCOME_NOT_READER_FIT', 'OGC_OUTCOME_WITHHELD', 'OGC_OUTCOME_PREMATURE'],
  },
  crossDoctrineAssignments: [
    { code: 'MULTI_ASK_FRAGMENTATION', assignTo: 'RTI' },
    { code: 'AGENCY_REMOVAL_OPTIONALITY_THEATER', assignTo: 'RTI' },
    { code: 'MANUFACTURED_SOCIAL_PROOF', assignTo: 'ILS' },
    { code: 'RECIPROCITY_DEBT_LAUNDERING', assignTo: 'RTI' },
    { code: 'NON_ASK_ASK', assignTo: 'RTI' },
  ],
} as const;
