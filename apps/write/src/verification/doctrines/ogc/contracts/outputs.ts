export type OgcEvidenceState = 'PRESENT' | 'ABSENT_EXPECTED' | 'ABSENT_ACCEPTABLE' | 'MISALIGNED' | 'SUPPRESSED' | 'FRAGMENTED' | 'CONFLICTING' | 'INSUFFICIENT_SCOPE';
export type OgcTruthState = 'TRUE' | 'FALSE' | 'BLOCKED';
export type OgcResolutionClass = 'GRAVITATIONAL' | 'STRONG' | 'MODERATE' | 'WEAK' | 'INERT' | 'BLOCKED';

export type OgcVariableOutput = {
  variableId: 'OV' | 'TR' | 'DE' | 'CF' | 'PS' | 'AP' | 'AM' | 'OF' | 'OGT' | 'DGD' | 'GCP' | 'GRC' | 'GH' | 'AC' | 'DELTA' | 'TRADEOFF';
  score: number; evidenceState: OgcEvidenceState; truthState: OgcTruthState; reasonCodes: string[]; explanation: string; batonContribution: Record<string, unknown>;
};

export type OgcDoctrineOutput = {
  doctrineId: 'OGC'; ogcBase: number; ogcFinal: number; band: string; doctrineTruthState: OgcTruthState; resolutionClass: OgcResolutionClass;
  doctrineReasonCodes: string[]; variables: Record<string, OgcVariableOutput>; baton: Record<string, unknown>; explanation: string; audit: Record<string, unknown>;
};
