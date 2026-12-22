import { ACCEPTANCE_RULES } from '../core/constants';
export function assertAcceptanceRules(input: { primaryDelta: number; preservationScore: number; overallMteDelta: number; tradeoffRisk: number; }) {
  return input.primaryDelta >= ACCEPTANCE_RULES.PRIMARY_DELTA_MIN && input.preservationScore >= ACCEPTANCE_RULES.PRESERVATION_SCORE_MIN && input.overallMteDelta >= ACCEPTANCE_RULES.MTE_DELTA_MIN && input.tradeoffRisk < ACCEPTANCE_RULES.TRADEOFF_RISK_MAX;
}
