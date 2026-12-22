import type { MciAlgorithmInputs } from '../contracts/inputs';
import { computeMCIBase } from '../algorithms/advanced/computeMCIBase';
import { computeActionBend } from '../algorithms/advanced/computeActionBend';
import { computeTrajectoryIntegrity } from '../algorithms/advanced/computeTrajectoryIntegrity';
import { computeClosureCoherence } from '../algorithms/advanced/computeClosureCoherence';
import { computeBacktraceStability } from '../algorithms/advanced/computeBacktraceStability';
import { computeForwardProjectionStability } from '../algorithms/advanced/computeForwardProjectionStability';
import { computeEscrowIntegrity } from '../algorithms/advanced/computeEscrowIntegrity';
import { computePingStability } from '../algorithms/advanced/computePingStability';
import { computeCatalystFactor } from '../algorithms/advanced/computeCatalystFactor';
import { computeSlingshotIntegrity } from '../algorithms/advanced/computeSlingshotIntegrity';
import { computeILSApplicability } from '../algorithms/applicability/computeILSApplicability';
import { computeRTIApplicability } from '../algorithms/applicability/computeRTIApplicability';
import { computeCTSApplicability } from '../algorithms/applicability/computeCTSApplicability';
import { computeESGApplicability } from '../algorithms/applicability/computeESGApplicability';
import { computeOGCApplicability } from '../algorithms/applicability/computeOGCApplicability';
import { computeRPIApplicability } from '../algorithms/applicability/computeRPIApplicability';
import { computeNTIApplicability } from '../algorithms/applicability/computeNTIApplicability';
import { computeFVRApplicability } from '../algorithms/applicability/computeFVRApplicability';
import { computeMTEApplicability } from '../algorithms/applicability/computeMTEApplicability';
import { computeMFDXApplicability } from '../algorithms/applicability/computeMFDXApplicability';
import { computeRATHApplicability } from '../algorithms/applicability/computeRATHApplicability';
import { computeResonanceEcho } from '../algorithms/overlays/computeResonanceEcho';
import { computeSabrinaDiscipline } from '../algorithms/overlays/computeSabrinaDiscipline';
import { computeServiceFunctionality } from '../algorithms/overlays/computeServiceFunctionality';
import { computeGauntletStress } from '../algorithms/overlays/computeGauntletStress';
import { computeDscpDrift } from '../algorithms/overlays/computeDscpDrift';
import { computeOverlayEnvelope } from '../algorithms/overlays/computeOverlayEnvelope';
import { clampRange } from '../math/clampRange';

export function runMCIAlgorithm(inputs: MciAlgorithmInputs) {
  const { startStrength, middleStrength, endStrength, variancePenalty } = inputs.structure;
  const d = inputs.doctrines;
  const c = inputs.chain;

  // Layer 1: Canonical base
  const mciBase = computeMCIBase({ endStrength, startStrength, variancePenalty });

  // Layer 2: Action bend
  const actionBend = computeActionBend({ NTI: d.NTI, OGC: d.OGC });

  // Applicability sections for all 11 prior doctrines
  const applicability = {
    ILS: computeILSApplicability({ ILS: d.ILS, startStrength, endStrength }),
    RTI: computeRTIApplicability(d.RTI),
    CTS: computeCTSApplicability({ CTS: d.CTS, variancePenalty }),
    ESG: computeESGApplicability(d.ESG),
    OGC: computeOGCApplicability({ OGC: d.OGC, endStrength }),
    RPI: computeRPIApplicability(d.RPI),
    NTI: computeNTIApplicability({ NTI: d.NTI, OGC: d.OGC }),
    FVR: computeFVRApplicability(d.FVR),
    MTE: computeMTEApplicability(d.MTE),
    MFDX: computeMFDXApplicability(d.MFDX),
    RATH: computeRATHApplicability(d.RATH),
  };

  // Layer 3: Closure coherence
  const closureCoherence = computeClosureCoherence({ CTS: d.CTS, MTE: d.MTE, RATH: d.RATH, MFDX: d.MFDX, RPI: d.RPI });

  // Layer 4: Integrity return layer
  const backtraceStability = computeBacktraceStability({ backwardTracePassed: c.backwardTracePassed, traceIntegrityPassed: c.traceIntegrityPassed, upstreamCount: c.upstreamCount, expectedUpstreamCount: c.expectedUpstreamCount });
  const forwardProjectionStability = computeForwardProjectionStability({ forwardReplayPassed: c.forwardReplayPassed, canonicalHashMatch: c.canonicalHashMatch, batonIntegrityPassed: c.batonIntegrityPassed });
  const escrowIntegrity = computeEscrowIntegrity({ batonIntegrityPassed: c.batonIntegrityPassed, traceIntegrityPassed: c.traceIntegrityPassed, canonicalHashMatch: c.canonicalHashMatch });
  const pingStability = computePingStability({ backwardTracePassed: c.backwardTracePassed, forwardReplayPassed: c.forwardReplayPassed, canonicalHashMatch: c.canonicalHashMatch });

  // Layer 5: IGI overlay support layer
  const resonanceEcho = computeResonanceEcho({ ESG: d.ESG, RPI: d.RPI, MTE: d.MTE });
  const sabrinaDiscipline = computeSabrinaDiscipline({ CTS: d.CTS, RTI: d.RTI, MFDX: d.MFDX });
  const serviceFunctionality = computeServiceFunctionality({ OGC: d.OGC, FVR: d.FVR, RATH: d.RATH });
  const gauntletStress = computeGauntletStress({ backwardTracePassed: c.backwardTracePassed, forwardReplayPassed: c.forwardReplayPassed, batonIntegrityPassed: c.batonIntegrityPassed, traceIntegrityPassed: c.traceIntegrityPassed });
  const dscpDrift = computeDscpDrift({ ILS: d.ILS, MFDX: d.MFDX, ESG: d.ESG, RPI: d.RPI });
  const overlayEnvelope = computeOverlayEnvelope({ resonanceEcho, sabrinaDiscipline, serviceFunctionality, gauntletStress, dscpDrift });

  // Closure composites
  const catalystFactor = computeCatalystFactor({ closureCoherence, backtraceStability, forwardProjectionStability, actionBend });
  const slingshotIntegrity = computeSlingshotIntegrity({ backtraceStability, forwardProjectionStability, pingStability, escrowIntegrity });
  const trajectoryIntegrity = computeTrajectoryIntegrity({ start: startStrength, middle: middleStrength, end: endStrength });

  // Layer 6: Final closure projection
  const mciFinal = clampRange(
    mciBase * 0.52 + actionBend * 0.14 + closureCoherence * 0.14 +
    backtraceStability * 0.06 + forwardProjectionStability * 0.06 +
    catalystFactor * 0.04 + overlayEnvelope * 0.04,
    -1, 1
  );

  const DELTA = mciFinal - (inputs.previousMci ?? mciBase);

  return {
    mciBase, mciFinal, startStrength, middleStrength, endStrength, variancePenalty,
    actionBend, closureCoherence, backtraceStability, forwardProjectionStability,
    escrowIntegrity, pingStability, catalystFactor, slingshotIntegrity, trajectoryIntegrity,
    resonanceEcho, sabrinaDiscipline, serviceFunctionality, gauntletStress, dscpDrift, overlayEnvelope,
    applicability, DELTA,
  };
}
