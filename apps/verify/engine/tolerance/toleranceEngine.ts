// engine/tolerance/toleranceEngine.ts
// ============================================================
// KLARITEE VERIFY — TOLERANCE ENGINE
// Given a (detector, documentType) pair, returns the maximum
// tolerated severity. If the engine produces a severity ABOVE
// the tolerance, the firing is erroneous and should be clamped.
// ============================================================

import type { DetectorCode, DocumentType, ToleranceProfile } from '../config/types';
import type { SeverityLevel } from '../config/detectorRegistry';
import { regulatoryFiling } from './profiles/regulatoryFiling';
import { earningsCommunication } from './profiles/earningsCommunication';
import { boardCommunication } from './profiles/boardCommunication';
import { investorUpdate } from './profiles/investorUpdate';
import { clientMemo } from './profiles/clientMemo';
import { internalPolicy } from './profiles/internalPolicy';
import { legalBrief } from './profiles/legalBrief';
import { compliance } from './profiles/compliance';
import { pressRelease } from './profiles/pressRelease';
import { marketingCopy } from './profiles/marketingCopy';
import { generalOther } from './profiles/generalOther';

const PROFILES: Record<DocumentType, ToleranceProfile> = {
  regulatory_filing: regulatoryFiling,
  earnings_communication: earningsCommunication,
  board_communication: boardCommunication,
  investor_update: investorUpdate,
  client_memo: clientMemo,
  internal_policy: internalPolicy,
  legal_brief: legalBrief,
  compliance: compliance,
  press_release: pressRelease,
  marketing_copy: marketingCopy,
  general_other: generalOther,
};

const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  NONE: 0, INFO: 1, LOW: 2, MED: 3, HIGH: 4, CRITICAL: 5,
};

export function severityExceeds(a: SeverityLevel, b: SeverityLevel): boolean {
  return (SEVERITY_ORDER[a] ?? 0) > (SEVERITY_ORDER[b] ?? 0);
}

export function severityMin(a: SeverityLevel, b: SeverityLevel): SeverityLevel {
  return (SEVERITY_ORDER[a] ?? 0) <= (SEVERITY_ORDER[b] ?? 0) ? a : b;
}

export function getMaxTolerance(code: DetectorCode, documentType: DocumentType): SeverityLevel {
  const profile = PROFILES[documentType] ?? PROFILES.general_other;
  return profile.tolerances[code] ?? ('HIGH' as SeverityLevel);
}

export function isDetectorSuppressed(code: DetectorCode, documentType: DocumentType): boolean {
  const profile = PROFILES[documentType] ?? PROFILES.general_other;
  return profile.suppressedDetectors.includes(code);
}

export function clampToTolerance(
  code: DetectorCode,
  documentType: DocumentType,
  rawSeverity: SeverityLevel
): { severity: SeverityLevel; clamped: boolean; toleranceMax: SeverityLevel } {
  const toleranceMax = getMaxTolerance(code, documentType);
  if (rawSeverity === 'NONE') return { severity: 'NONE' as SeverityLevel, clamped: false, toleranceMax };
  if (severityExceeds(rawSeverity, toleranceMax)) return { severity: toleranceMax, clamped: true, toleranceMax };
  return { severity: rawSeverity, clamped: false, toleranceMax };
}

export function getProfile(documentType: DocumentType): ToleranceProfile {
  return PROFILES[documentType] ?? PROFILES.general_other;
}

export function getExpectedScoreRange(documentType: DocumentType): [number, number] {
  return (PROFILES[documentType] ?? PROFILES.general_other).expectedCompositeRange;
}

export function getAllProfiles(): Record<DocumentType, ToleranceProfile> {
  return PROFILES;
}
