import { MCI_REASON_CODES, type MciReasonCode } from '../core/reasonCodes';
export function buildDoctrineReasonCodes(mciFinal: number, startStrength: number, endStrength: number, variancePenalty: number, actionBend: number, trajectoryIntegrity: number, closureCoherence?: number, backtraceStability?: number, forwardProjectionStability?: number, resonanceEcho?: number, sabrinaDiscipline?: number, serviceFunctionality?: number, gauntletStress?: number, dscpDrift?: number, slingshotIntegrity?: number, catalystFactor?: number): MciReasonCode[] {
  const codes = new Set<MciReasonCode>();
  if (mciFinal >= 0.20) codes.add(MCI_REASON_CODES.MCI_POSITIVE_CURVATURE);
  else if (mciFinal >= 0.0) codes.add(MCI_REASON_CODES.MCI_STABLE_CURVATURE);
  else if (mciFinal >= -0.20) codes.add(MCI_REASON_CODES.MCI_FLATTENING);
  else codes.add(MCI_REASON_CODES.MCI_COLLAPSE);
  if (endStrength >= 0.60) codes.add(MCI_REASON_CODES.MCI_END_STRENGTH_HIGH);
  if (startStrength <= 0.30) codes.add(MCI_REASON_CODES.MCI_START_STRENGTH_WEAK);
  if (variancePenalty >= 0.15) codes.add(MCI_REASON_CODES.MCI_VARIANCE_HIGH);
  if (actionBend >= 0.30) codes.add(MCI_REASON_CODES.MCI_ACTION_BEND_PRESENT);
  if (trajectoryIntegrity <= 0.40) codes.add(MCI_REASON_CODES.MCI_TRAJECTORY_INTEGRITY_WEAK);
  if (closureCoherence !== undefined && closureCoherence >= 0.50) codes.add(MCI_REASON_CODES.MCI_CLOSURE_COHERENT);
  if (backtraceStability !== undefined && backtraceStability >= 0.75) codes.add(MCI_REASON_CODES.MCI_BACKTRACE_STABLE);
  if (forwardProjectionStability !== undefined && forwardProjectionStability >= 0.75) codes.add(MCI_REASON_CODES.MCI_FORWARD_PROJECTION_STABLE);
  if (resonanceEcho !== undefined && resonanceEcho >= 0.50) codes.add(MCI_REASON_CODES.MCI_RESONANCE_ECHO_PRESENT);
  if (sabrinaDiscipline !== undefined && sabrinaDiscipline >= 0.50) codes.add(MCI_REASON_CODES.MCI_SABRINA_DISCIPLINE_PRESENT);
  if (serviceFunctionality !== undefined && serviceFunctionality >= 0.50) codes.add(MCI_REASON_CODES.MCI_SERVICE_FUNCTIONALITY_PRESENT);
  if (gauntletStress !== undefined && gauntletStress >= 0.60) codes.add(MCI_REASON_CODES.MCI_GAUNTLET_STRESS_HIGH);
  if (dscpDrift !== undefined && dscpDrift >= 0.50) codes.add(MCI_REASON_CODES.MCI_DSCP_DRIFT_HIGH);
  if (slingshotIntegrity !== undefined && slingshotIntegrity >= 0.75) codes.add(MCI_REASON_CODES.MCI_SLINGSHOT_INTEGRITY_STRONG);
  if (catalystFactor !== undefined && catalystFactor >= 0.50) codes.add(MCI_REASON_CODES.MCI_CATALYST_PRESENT);
  return [...codes];
}
