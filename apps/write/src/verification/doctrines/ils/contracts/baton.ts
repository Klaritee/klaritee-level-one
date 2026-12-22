import { ILSReasonCode } from '../core/reasonCodes';

export interface ILSBaton {
  doctrineId: 'ILS';
  doctrineVersion: string;
  contextResetState: number;
  timingObscurityState: number;
  readerContextAnchorState: number;
  carryoverExpectationState: number;
  burdenSignal: number;
  doctrineReasonCodeRefs: ILSReasonCode[];
  qualifiedAbsenceRefs: string[];
  contradictionRefs: string[];
  witnessDigest: null;
  reasoningDigest: null;
  receiptDigestRefs: [];
  resolutionClass: 'GREEN' | 'AMBER' | 'RED';
}

export interface CTSBridge {
  upstreamDoctrineId: 'ILS';
  continuityState: number;
  burdenSignal: number;
  reasonCodeRefs: ILSReasonCode[];
  resolutionClass: 'GREEN' | 'AMBER' | 'RED';
}
