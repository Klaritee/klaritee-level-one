/**
 * Relay contracts — canonical types for the multi-doctrine relay chain.
 */
import type { FindingFamily, FindingFamilySubtype } from '../../../narrative/findings/findingFamilyRegistry';
import type { SeverityTier, EvidenceState, DoctrineTruthState } from './computeSeverityTier';

export type DoctrineId = 'ILS' | 'RTI' | 'CTS' | 'ESG' | 'OGC' | 'RPI' | 'NTI' | 'FVR' | 'MTE' | 'MFDX' | 'RATH' | 'MCI';

export type FindingFamilyAttributionMethod =
  | 'DIRECT_EVIDENCE'
  | 'PHRASE_MATCH'
  | 'DOCTRINE_ANCHOR'
  | 'MESSAGE_LEVEL';

export type FindingFamilyAttribution = {
  reasonCode: string;
  findingFamily: FindingFamily;
  findingFamilySubtype: FindingFamilySubtype;
  severityTier: SeverityTier;
  severityTierReason: {
    variableScore: number;
    evidenceState: EvidenceState;
    truthState: DoctrineTruthState;
  };
  span: {
    sentenceId: string;
    charStart: number;
    charEnd: number;
    excerpt: string;
    attributionMethod: FindingFamilyAttributionMethod;
  };
  sentenceTemplate: {
    family: FindingFamily;
    tier: SeverityTier;
    sentence: string;
    sentenceHash: string;
    libraryVersion: string;
  };
};

export type NormalizedDoctrineResult = {
  doctrineId: DoctrineId;
  scores: { base: number; final: number };
  band: string;
  doctrineTruthState: string;
  resolutionClass: string;
  doctrineReasonCodes: string[];
  variables: Record<string, { score: number; evidenceState: string; truthState: string; reasonCodes: string[]; explanation: string }>;
  baton: Record<string, unknown>;
  audit: Record<string, unknown> | null;
  explanation: string;
  batonConsumption: 'NATIVE_RUNTIME' | 'RELAY_BRIDGED' | 'STRUCTURAL_ONLY';
  findingFamilyAttributions?: FindingFamilyAttribution[];
};

export type NormalizedBaton = {
  doctrineId: DoctrineId;
  fields: Record<string, unknown>;
  reasonCodeRefs: string[];
  resolutionClass: string;
};

export type RelayHop = {
  doctrineId: DoctrineId;
  result: NormalizedDoctrineResult;
  baton: NormalizedBaton;
  priorBaton: NormalizedBaton | null;
};

export type BackwardTraceEntry = {
  doctrineId: DoctrineId;
  scores: { base: number; final: number };
  band: string;
  doctrineTruthState: string;
  resolutionClass: string;
  reasonCodes: string[];
  batonFields: Record<string, unknown>;
};

export type BackwardTrace = {
  chain: BackwardTraceEntry[];
  sourceInput: string;
};

// --- Per-deliverable proof types ---

export type DeliverableVerdict = 'DONE' | 'NOT_DONE';

export type RelayDeliverableProof = {
  deliverableId: string;
  deliverableName: string;
  required: boolean;
  implemented: boolean;
  fullyImplemented: boolean;
  correctLocation: boolean;
  correctAuthorityPath: boolean;
  proofProvided: boolean;
  scopeClean: boolean;
  codeProof: string;
  runtimeProof: string;
  testProof: string;
  beforeAfterBehavior: string;
  verdict: DeliverableVerdict;
};

export type RelayProofMatrix = {
  deliverables: RelayDeliverableProof[];
};

export type RelayFinalReview = {
  pass1: Record<string, DeliverableVerdict>;
  pass2: {
    scopeClean: boolean;
    authorityClean: boolean;
    silentSimplification: boolean;
    hiddenPartialCompletion: boolean;
  };
  pass3: {
    codeProofSufficient: boolean;
    runtimeProofSufficient: boolean;
    testsRelevantAndSufficient: boolean;
    finalVerdictJustified: boolean;
  };
  finalVerdict: DeliverableVerdict;
};

export type SentenceRecord = {
  sentenceId: string;
  ordinal: number;
  charStart: number;
  charEnd: number;
  text: string;
};

export type RelayReceipt = {
  sourceInputHash: string;
  canonicalChainHash: string;
  canonicalBatonLineageHash: string;
  deterministic: boolean;
  proofMatrix: RelayProofMatrix;
  finalReview: RelayFinalReview;
  segmentation: {
    tokenizerVersion: string;
    canonicalTextHash: string;
    canonicalText: string;
    sentenceCount: number;
    sentences: SentenceRecord[];
  };
  findingFamilyCoverage: {
    libraryVersion: string;
    registryVersion: string;
    genericPhraseListVersion: string;
    attributedReasonCodeCount: number;
  };
};

export type RelayResult = {
  sourceInput: string;
  chain: RelayHop[];
  batonLineage: NormalizedBaton[];
  backwardTrace: BackwardTrace;
  replayVerification: { passed: boolean; details: string };
  deterministic: boolean;
  audit: Record<string, unknown>;
  receipt: RelayReceipt;
};
