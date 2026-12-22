import type { DoctrineId } from './doctrineIds';
import type { LegalEvidenceState, LegalTruthState } from './legalStates';
import type { LegalResolutionClass } from './truthResolutionClasses';
import type { CanonicalReasonCode } from './reasonCodeTypes';
import type { DoctrineBaton } from './doctrineBatonTypes';
import type { WitnessEvent, QualifiedAbsenceEvent, ContradictionEvent } from './witnessTypes';
import type { ReplayEnvelope, ReceiptEnvelope } from './receiptTypes';
import type { CanonicalSchemaVersion } from './canonicalSchemaVersion';
import type { DoctrineVersionRegistry } from './doctrineVersionRegistry';

export type VerificationRound =
  | 'ROUND_1_BASELINE'
  | 'ROUND_2_REPEATABILITY'
  | 'ROUND_3_MUTATION'
  | 'ROUND_4_ADVERSARIAL'
  | 'ROUND_5_STABILITY';

export type VerificationMode = 'BASELINE' | 'REPEAT' | 'MUTATION' | 'ADVERSARIAL' | 'STABILITY';

export type VerificationDimension =
  | 'DOCTRINE_COMPLIANCE'
  | 'WITNESS_INTEGRITY'
  | 'RESOLUTION_INTEGRITY'
  | 'DEVIATION_SENSITIVITY'
  | 'STRUCTURAL_INTEGRITY';

export type VerificationVerdict = 'PASS' | 'FAIL' | 'BLOCKED';

export type VerificationDimensionReport = {
  dimension: VerificationDimension;
  verdict: VerificationVerdict;
  checksRun: number;
  checksPassed: number;
  checkResults: Array<{ name: string; pass: boolean; message?: string }>;
  failureCodes: string[];
  notes: string[];
};

export type VerificationRoundReport = {
  round: VerificationRound;
  mode: VerificationMode;
  repetitionIndex: number;
  dimensionReports: VerificationDimensionReport[];
};

export type VerificationCell = {
  round: VerificationRound;
  mode: VerificationMode;
  repetitionIndex: number;
  dimension: VerificationDimension;
  verdict: VerificationVerdict;
  checksRun: number;
  checksPassed: number;
  failureCodes: string[];
  notes: string[];
};

export type VerificationMatrix = {
  cells: VerificationCell[];
  overallCompliance: boolean;
  failedDimensions: VerificationDimension[];
  failedRounds: VerificationRound[];
  blockedDimensions: VerificationDimension[];
  blockedRounds: VerificationRound[];
  missingRequiredDimensions: VerificationDimension[];
  missingRequiredRounds: VerificationRound[];
};

export type VerificationReport = {
  runId: string;
  fixtureId: string;
  rounds: VerificationRoundReport[];
  overallCompliance: boolean;
  overallVerificationIndex: number;
  failedDimensions: VerificationDimension[];
  failedRounds: VerificationRound[];
  blockedDimensions: VerificationDimension[];
  blockedRounds: VerificationRound[];
  missingRequiredDimensions: VerificationDimension[];
  missingRequiredRounds: VerificationRound[];
  doctrineCoverage: Record<string, number>;
  driftSummary: {
    evasionDetected: boolean;
    contradictionCount: number;
    suppressionCount: number;
    fragmentationCount: number;
    falsePassDetected: boolean;
    notes: string[];
  };
  trace: {
    failurePaths: string[];
    orphanVariables: string[];
    orphanWitnesses: string[];
    illegalStates: string[];
  };
  summaryNotes: string[];
};

export type VariableOutputPacket = {
  doctrineId: DoctrineId;
  variableId: string;
  variableLabel: string;
  score: number;
  evidenceState: LegalEvidenceState;
  truthState: LegalTruthState;
  reasonCodes: CanonicalReasonCode[];
  witnessChain: WitnessEvent[];
  absenceChain: QualifiedAbsenceEvent[];
  contradictionChain: ContradictionEvent[];
  expectedByContext: string;
  observedPresent: boolean;
  observedAbsent: boolean;
  zoneCoverage: string[];
  structuralNotes: string[];
  blockingReason: string | null;
  legalClaim: string;
  explanation: string;
  batonContribution: string[];
  derivedFrom: string[];
};

export type DoctrineResultPacket = {
  doctrineId: DoctrineId;
  doctrineVersion: string;
  variables: VariableOutputPacket[];
  doctrineTruthState: LegalTruthState;
  doctrineReasonCodes: CanonicalReasonCode[];
  doctrineExplanation: string;
  baton: DoctrineBaton;
  resolutionClass: LegalResolutionClass;
  reasoningDigestRefs: string[];
};

export type InvariantVerdict = {
  name: string;
  pass: boolean;
  message: string;
};

export type FoundationalOutputEnvelope = {
  schemaVersion: CanonicalSchemaVersion;
  engineVersion: string;
  doctrineVersions: DoctrineVersionRegistry;
  canonicalInput: string;
  normalizedInput: string;
  runtimeMetadata: {
    runId: string;
    timestamp: string;
  };
  receipts: ReceiptEnvelope;
  invariantVerdicts: InvariantVerdict[];
  doctrineResults?: DoctrineResultPacket[];
  replayEnvelope: ReplayEnvelope;
  batonRefs: string[];
};
