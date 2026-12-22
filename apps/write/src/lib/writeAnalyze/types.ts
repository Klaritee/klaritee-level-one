export const CANONICAL_DOCTRINE_ORDER = [
  "ILS",
  "RTI",
  "CTS",
  "ESG",
  "OGC",
  "RPI",
  "NTI",
  "FVR",
  "MTE",
  "MFDX",
  "RATH",
  "MCI",
] as const;

export type DoctrineId = (typeof CANONICAL_DOCTRINE_ORDER)[number];

export type DoctrineTruthState = "TRUE" | "FALSE" | "BLOCKED";

export type EvidenceState =
  | "PRESENT"
  | "ABSENT_EXPECTED"
  | "ABSENT_ACCEPTABLE"
  | "MISALIGNED"
  | "SUPPRESSED"
  | "FRAGMENTED"
  | "CONFLICTING"
  | "INSUFFICIENT_SCOPE";

export type BatonConsumption =
  | "NATIVE_RUNTIME"
  | "RELAY_BRIDGED"
  | "STRUCTURAL_ONLY";

export type ClaimabilityReasonCode =
  | "INPUT_TOO_SHORT"
  | "INSUFFICIENT_LEXICAL_MATERIAL"
  | "FRAGMENT_ONLY_NO_CLAUSE"
  | "INSUFFICIENT_STRUCTURAL_COMPLEXITY"
  | "INSUFFICIENT_WITNESSABLE_CONTENT"
  | "ACKNOWLEDGMENT_ONLY";

export type Verdict = "DONE" | "NOT_DONE";

export type SentenceSection =
  | "heroVerdict"
  | "spotOn"
  | "effortCheck"
  | "worthAdjusting"
  | "atAGlance"
  | "zoom";

export type BandSeverity =
  | "CRITICAL"
  | "HIGH"
  | "MODERATE"
  | "LOW"
  | "MINIMAL"
  | "CLEAN"
  | "UNKNOWN";

export type VisualSeverity =
  | "critical"
  | "high"
  | "moderate"
  | "low"
  | "minimal"
  | "clean"
  | "unknown";

export type VariableResult = {
  score: number;
  evidenceState: EvidenceState;
  truthState: DoctrineTruthState;
  reasonCodes: string[];
  explanation: string;
};

export type NormalizedBaton = {
  doctrineId: DoctrineId;
  fields: Record<string, unknown>;
  reasonCodeRefs: string[];
  resolutionClass: string;
};

export type NormalizedDoctrineResult = {
  doctrineId: DoctrineId;
  scores: {
    base: number;
    final: number;
  };
  band: string;
  doctrineTruthState: DoctrineTruthState;
  resolutionClass: string;
  doctrineReasonCodes: string[];
  variables: Record<string, VariableResult>;
  baton: Record<string, unknown>;
  audit: Record<string, unknown> | null;
  explanation: string;
  batonConsumption: BatonConsumption;
};

export type RelayHop = {
  doctrineId: DoctrineId;
  result: NormalizedDoctrineResult;
  baton: NormalizedBaton;
  priorBaton: NormalizedBaton | null;
};

export type BackwardTraceEntry = {
  doctrineId: DoctrineId;
  scores: {
    base: number;
    final: number;
  };
  band: string;
  doctrineTruthState: DoctrineTruthState;
  resolutionClass: string;
  reasonCodes: string[];
  batonFields: Record<string, unknown>;
};

export type BackwardTrace = {
  chain: BackwardTraceEntry[];
  sourceInput: string;
};

export type BatonIntegrityHopResult = {
  doctrineId: string;
  hasBaton: boolean;
  hasFields: boolean;
  hasResolutionClass: boolean;
  hasPriorBaton: boolean;
  priorBatonDoctrineId: string | null;
};

export type RelayAuditPacket = {
  doctrineCount: number;
  doctrineIds: string[];
  batonHopCount: number;
  backwardTraceLength: number;
  replayVerification: {
    passed: boolean;
    details: string;
  };
  batonIntegrity: {
    passed: boolean;
    hopResults: BatonIntegrityHopResult[];
    failures: string[];
  };
  traceIntegrity: {
    passed: boolean;
    failures: string[];
  };
  allPassed: boolean;
};

export type DeliverableProof = {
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
  verdict: Verdict;
};

export type RelayReceipt = {
  sourceInputHash: string;
  canonicalChainHash: string;
  canonicalBatonLineageHash: string;
  deterministic: boolean;
  proofMatrix: {
    deliverables: DeliverableProof[];
  };
  finalReview: {
    pass1: Record<string, Verdict>;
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
    finalVerdict: Verdict;
  };
};

export type RelayResult = {
  sourceInput: string;
  chain: RelayHop[];
  batonLineage: NormalizedBaton[];
  backwardTrace: BackwardTrace;
  replayVerification: {
    passed: boolean;
    details: string;
  };
  deterministic: boolean;
  audit: RelayAuditPacket;
  receipt: RelayReceipt;
};

export type SentenceField = {
  sentence: string;
  poolKey: string;
  index: number;
  seed: string;
};

export type AtAGlanceRow = {
  doctrineId: string;
  band: string;
  bandLabel: string;
  score: number;
  truthState: string;
  resolutionClass: string;
  potentialLabel: string;
  truthLabel: string;
};

export type PresentationLayer = {
  heroVerdict: SentenceField;
  spotOn: SentenceField;
  effortCheck: SentenceField;
  worthAdjusting: SentenceField;
  atAGlance: {
    opener: SentenceField;
    rows: AtAGlanceRow[];
  };
  zoom: {
    opener: SentenceField;
    doctrineIntros: Record<string, string>;
  };
};

export type SentenceReceiptSection = {
  section: SentenceSection;
  poolKey: string;
  index: number;
  seed: string;
  sentenceHash: string;
  libraryVersion: string;
};

export type SentenceReceipt = {
  libraryVersion: string;
  sentenceReceiptHash: string;
  sections: SentenceReceiptSection[];
};

export type ClaimabilityMetrics = {
  normalizedLength: number;
  tokenCount: number;
  alphaTokenCount: number;
  uniqueAlphaTokenCount: number;
  clauseCount: number;
  meaningfulCharacterCount: number;
  hasTerminalPunctuation: boolean;
  hasSubjectActionStructure: boolean;
  isAcknowledgmentOnly: boolean;
  isFragmentOnly: boolean;
};

export type ClaimabilityDecision = {
  state: "CLAIMABLE" | "NON_CLAIMABLE";
  reasonCodes: ClaimabilityReasonCode[];
  explanation: string;
  metrics: ClaimabilityMetrics;
  classifierVersion: string;
};

export type ClaimabilityReceipt = {
  sourceInputHash: string;
  claimabilityReceiptHash: string;
  state: "CLAIMABLE" | "NON_CLAIMABLE";
  reasonCodes: ClaimabilityReasonCode[];
  metrics: ClaimabilityMetrics;
  classifierVersion: string;
};

export type SpanAttribution = {
  state: string;
  label: string;
};

export type WriteAnalyzeErrorResponse = {
  success: false;
  error: string;
};

export type WriteAnalyzeNonClaimableResponse = {
  success: true;
  claimability: "NON_CLAIMABLE";
  engineVersion: string;
  contractVersion: string;
  claimabilityDecision: ClaimabilityDecision;
  claimabilityReceipt: ClaimabilityReceipt;
  spanAttribution: SpanAttribution;
};

export type WriteAnalyzeClaimableResponse = {
  success: true;
  claimability: "CLAIMABLE";
  engineVersion: string;
  contractVersion: string;
  data: RelayResult;
  sentences: PresentationLayer;
  sentenceReceipt: SentenceReceipt;
  spanAttribution: SpanAttribution;
};

export type WriteAnalyzeResponse =
  | WriteAnalyzeErrorResponse
  | WriteAnalyzeNonClaimableResponse
  | WriteAnalyzeClaimableResponse;
