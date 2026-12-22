import { REWRITE_INTENSITY_WEIGHTS } from '../core/constants';
export function classifyRewriteIntensity(input: { failureSeverity: number; cascadeRisk: number; tradeoffRisk: number; recoveryWindowExceeded: number; }): 'low' | 'moderate' | 'high' | 'full_rebuild' {
  const score = input.failureSeverity * REWRITE_INTENSITY_WEIGHTS.FAILURE_SEVERITY + input.cascadeRisk * REWRITE_INTENSITY_WEIGHTS.CASCADE_RISK + input.tradeoffRisk * REWRITE_INTENSITY_WEIGHTS.TRADEOFF_RISK + input.recoveryWindowExceeded * REWRITE_INTENSITY_WEIGHTS.RECOVERY_WINDOW_EXCEEDED;
  if (score >= 0.85) return 'full_rebuild'; if (score >= 0.65) return 'high'; if (score >= 0.35) return 'moderate'; return 'low';
}
