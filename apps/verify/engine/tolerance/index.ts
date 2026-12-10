// engine/tolerance/index.ts
export { getMaxTolerance, clampToTolerance, isDetectorSuppressed, getProfile, getAllProfiles, getExpectedScoreRange, severityExceeds } from './toleranceEngine';
export { regulatoryFiling } from './profiles/regulatoryFiling';
export { earningsCommunication } from './profiles/earningsCommunication';
export { boardCommunication } from './profiles/boardCommunication';
export { investorUpdate } from './profiles/investorUpdate';
export { clientMemo } from './profiles/clientMemo';
export { internalPolicy } from './profiles/internalPolicy';
export { legalBrief } from './profiles/legalBrief';
export { compliance } from './profiles/compliance';
export { pressRelease } from './profiles/pressRelease';
export { marketingCopy } from './profiles/marketingCopy';
export { generalOther } from './profiles/generalOther';
