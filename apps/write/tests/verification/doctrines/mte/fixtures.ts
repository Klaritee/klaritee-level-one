import type { MteAlgorithmInputs } from '../../../../src/verification/doctrines/mte/contracts/inputs';

export const sampleHighIntegrity = (): MteAlgorithmInputs => ({
  doctrines: { ils: 0.15, rti: 0.80, cts: 0.75, esg: 0.80, ogc: 0.70, rpi: 0.75, nti: 0.70, fvr: 0.30 },
  replay: { replayPassed: true, byteIdentical: true, canonicalHashMatch: true },
  escrow: { batonIntegrityPassed: true, traceIntegrityPassed: true, upstreamCount: 8, expectedUpstreamCount: 8 },
  purpose: 'PROPOSAL',
});

export const sampleFailure = (): MteAlgorithmInputs => ({
  doctrines: { ils: 0.85, rti: 0.10, cts: 0.10, esg: 0.10, ogc: 0.05, rpi: 0.10, nti: 0.05, fvr: 5.0 },
  replay: { replayPassed: false, byteIdentical: false, canonicalHashMatch: false },
  escrow: { batonIntegrityPassed: false, traceIntegrityPassed: false, upstreamCount: 3, expectedUpstreamCount: 8 },
  purpose: 'NUDGE',
});
