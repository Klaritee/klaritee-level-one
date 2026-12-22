import { RTIReasonCode } from '../core/reasonCodes';

export interface RTIBaton {
  doctrineId: 'RTI';
  doctrineVersion: string;
  exchangeLegitimacyState: number;
  askSupportState: number;
  agencyIntegrityState: number;
  frictionProfile: number;
  reciprocityDebtState: number;
  doctrineReasonCodeRefs: RTIReasonCode[];
  qualifiedAbsenceRefs: string[];
  contradictionRefs: string[];
  witnessDigest: null;
  reasoningDigest: null;
  receiptDigestRefs: [];
  resolutionClass: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface CTSBridge {
  upstreamDoctrineId: 'RTI';
  exchangeLegitimacyState: number;
  askSupportState: number;
  agencyIntegrityState: number;
  reciprocityDebtState: number;
  reasonCodeRefs: RTIReasonCode[];
  resolutionClass: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}
