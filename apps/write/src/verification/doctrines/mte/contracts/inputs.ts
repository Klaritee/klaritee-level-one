import type { MtePurpose, MteEdgeType } from '../core/edgeTypes';
export type DoctrineContributionInputs = { ils: number; rti: number; cts: number; esg: number; ogc: number; rpi: number; nti: number; fvr: number; };
export type ReplayIntegrityInputs = { replayPassed: boolean; byteIdentical: boolean; canonicalHashMatch: boolean; };
export type EscrowIntegrityInputs = { batonIntegrityPassed: boolean; traceIntegrityPassed: boolean; upstreamCount: number; expectedUpstreamCount: number; };
export type MteAlgorithmInputs = { doctrines: DoctrineContributionInputs; replay: ReplayIntegrityInputs; escrow: EscrowIntegrityInputs; previousMte?: number; purpose: MtePurpose; edgeType?: MteEdgeType; };
