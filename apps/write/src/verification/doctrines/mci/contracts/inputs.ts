export type MciAlgorithmInputs = {
  structure: { startStrength: number; middleStrength: number; endStrength: number; variancePenalty: number; };
  doctrines: { ILS: number; RTI: number; CTS: number; ESG: number; OGC: number; RPI: number; NTI: number; FVR: number; MTE: number; MFDX: number; RATH: number; };
  chain: { backwardTracePassed: boolean; forwardReplayPassed: boolean; batonIntegrityPassed: boolean; traceIntegrityPassed: boolean; canonicalHashMatch: boolean; upstreamCount: number; expectedUpstreamCount: number; };
  previousMci?: number;
  purpose: 'NUDGE' | 'FOLLOW_UP' | 'PROPOSAL' | 'PRICING' | 'RESOURCE' | 'RECONNECT';
  edgeType?: 'TRAJECTORY_DRIFT' | 'SHARP_FINISH' | 'REPLAY_STRESS' | 'NONE';
};
