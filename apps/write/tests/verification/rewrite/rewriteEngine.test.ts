import { classifyRewriteIntensity } from '../../../src/verification/rewrite/detection/classifyRewriteIntensity';
import { detectPrimaryFailure } from '../../../src/verification/rewrite/detection/detectPrimaryFailure';
import { rankFailureDomains } from '../../../src/verification/rewrite/priority/rankFailureDomains';
import { computeTradeoffRisk } from '../../../src/verification/rewrite/tradeoff/computeTradeoffRisk';
import { applyTradeoffControls } from '../../../src/verification/rewrite/tradeoff/applyTradeoffControls';
import { computePreservationScore } from '../../../src/verification/rewrite/preservation/computePreservationScore';
import { assertAcceptanceRules } from '../../../src/verification/rewrite/verification/assertAcceptanceRules';
import { classifyImprovement } from '../../../src/verification/rewrite/verification/classifyImprovement';
import { selectInterventionSet } from '../../../src/verification/rewrite/interventions/selectInterventionSet';
import { REWRITE_PRIORITY_ORDER } from '../../../src/verification/rewrite/core/priorityOrder';
import { INTERVENTION_TYPES } from '../../../src/verification/rewrite/core/interventionTypes';
import type { DraftAnalysis, ConstructScore } from '../../../src/verification/rewrite/contracts/api';

function mockAnalysis(overrides: Partial<Record<string, Partial<ConstructScore>>> = {}): DraftAnalysis {
  const defaultScore: ConstructScore = { score: 0.50, band: 'Moderate', confidence: 1, reasonCodes: [] };
  const constructs = ['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI'] as const;
  const scores: Record<string, ConstructScore> = {};
  for (const c of constructs) scores[c] = { ...defaultScore, ...(overrides[c] ?? {}) };
  return { meta: { engineVersion: '2026.1.0', runId: 'test', timestamp: new Date().toISOString() }, classification: { draftClass: 'standard', purposeClass: 'nudge', relationshipState: 'cold', messageTemperature: 'cool', askBurden: 'AB3' }, scores: scores as DraftAnalysis['scores'], structuralMaps: {}, sentenceScores: [] };
}

describe('Detection Layer', () => {
  it('classifies rewrite intensity correctly', () => {
    expect(classifyRewriteIntensity({ failureSeverity: 0.1, cascadeRisk: 0.1, tradeoffRisk: 0.1, recoveryWindowExceeded: 0.1 })).toBe('low');
    expect(classifyRewriteIntensity({ failureSeverity: 0.5, cascadeRisk: 0.5, tradeoffRisk: 0.5, recoveryWindowExceeded: 0.5 })).toBe('moderate');
    expect(classifyRewriteIntensity({ failureSeverity: 0.8, cascadeRisk: 0.8, tradeoffRisk: 0.8, recoveryWindowExceeded: 0.8 })).toBe('high');
    expect(classifyRewriteIntensity({ failureSeverity: 1.0, cascadeRisk: 1.0, tradeoffRisk: 1.0, recoveryWindowExceeded: 1.0 })).toBe('full_rebuild');
  });

  it('detects primary failure as lowest score in priority order', () => {
    const analysis = mockAnalysis({ ILS: { score: 0.20 }, OGC: { score: 0.10 } });
    expect(detectPrimaryFailure(analysis)).toBe('OGC'); // OGC has lower score
  });

  it('prefers earlier tier when scores are tied', () => {
    const analysis = mockAnalysis({ ILS: { score: 0.20 }, OGC: { score: 0.20 } });
    expect(detectPrimaryFailure(analysis)).toBe('ILS'); // ILS is tier 1, checked first
  });

  it('detects lowest score as primary when tier is same', () => {
    const analysis = mockAnalysis({ ILS: { score: 0.30 }, CTS: { score: 0.10 } });
    expect(detectPrimaryFailure(analysis)).toBe('CTS');
  });
});

describe('Priority Layer', () => {
  it('ranks failure domains by tier then severity', () => {
    const analysis = mockAnalysis({ NTI: { score: 0.30 }, ILS: { score: 0.40 }, OGC: { score: 0.20 } });
    const ranked = rankFailureDomains(analysis);
    expect(ranked[0]).toBe('ILS'); // Tier 1
  });

  it('priority order has 5 tiers', () => {
    expect(REWRITE_PRIORITY_ORDER.length).toBe(5);
  });
});

describe('Tradeoff Layer', () => {
  it('computes zero risk for empty edges', () => {
    expect(computeTradeoffRisk([])).toBe(0);
  });

  it('computes risk correctly', () => {
    expect(computeTradeoffRisk([{ positiveGain: 0.5, negativeImpact: 0.5, couplingWeight: 1.0 }])).toBeCloseTo(0.25, 5);
  });

  it('applies safe preferred order when risk is high', () => {
    const result = applyTradeoffControls({ tradeoffRisk: 0.50, interventions: ['INSERT', 'REORDER', 'REDUCE_ASK'] });
    expect(result[0]).toBe('REORDER');
  });

  it('returns unchanged when risk is low', () => {
    const input = ['INSERT', 'REORDER'];
    expect(applyTradeoffControls({ tradeoffRisk: 0.10, interventions: input })).toEqual(input);
  });
});

describe('Preservation Layer', () => {
  it('returns 1 when all signals preserved', () => {
    expect(computePreservationScore({ protectedSignals: ['A', 'B'], preservedSignals: ['A', 'B'] })).toBe(1);
  });

  it('returns 0.5 when half preserved', () => {
    expect(computePreservationScore({ protectedSignals: ['A', 'B'], preservedSignals: ['A'] })).toBe(0.5);
  });

  it('returns 1 when nothing to protect', () => {
    expect(computePreservationScore({ protectedSignals: [], preservedSignals: [] })).toBe(1);
  });
});

describe('Verification Layer', () => {
  it('accepts when all rules pass', () => {
    expect(assertAcceptanceRules({ primaryDelta: 0.10, preservationScore: 0.90, overallMteDelta: 0.08, tradeoffRisk: 0.10 })).toBe(true);
  });

  it('rejects when primary delta too small', () => {
    expect(assertAcceptanceRules({ primaryDelta: 0.02, preservationScore: 0.90, overallMteDelta: 0.08, tradeoffRisk: 0.10 })).toBe(false);
  });

  it('rejects when tradeoff risk too high', () => {
    expect(assertAcceptanceRules({ primaryDelta: 0.10, preservationScore: 0.90, overallMteDelta: 0.08, tradeoffRisk: 0.50 })).toBe(false);
  });

  it('classifies structural recovery', () => {
    expect(classifyImprovement({ accepted: true, primaryDelta: 0.15, overallMteDelta: 0.12, tradeoffRisk: 0.10 })).toBe('structural_recovery');
  });

  it('classifies regression', () => {
    expect(classifyImprovement({ accepted: false, primaryDelta: -0.05, overallMteDelta: -0.03, tradeoffRisk: 0.10 })).toBe('regression');
  });

  it('classifies cosmetic improvement', () => {
    expect(classifyImprovement({ accepted: false, primaryDelta: 0.02, overallMteDelta: 0.01, tradeoffRisk: 0.10 })).toBe('cosmetic_improvement');
  });
});

describe('Intervention Layer', () => {
  it('all 10 intervention types defined', () => {
    expect(INTERVENTION_TYPES.length).toBe(10);
  });

  it('selects interventions based on reason codes', () => {
    const analysis = mockAnalysis({ ILS: { score: 0.20, reasonCodes: ['ILS_CONTEXT_RESET'] } });
    const interventions = selectInterventionSet(['ILS'], analysis);
    expect(interventions.length).toBeGreaterThan(0);
    expect(interventions[0].reasonCode).toBe('ILS_CONTEXT_RESET');
  });

  it('returns empty for unknown reason codes', () => {
    const analysis = mockAnalysis({ ILS: { score: 0.20, reasonCodes: ['UNKNOWN_CODE'] } });
    const interventions = selectInterventionSet(['ILS'], analysis);
    expect(interventions.length).toBe(0);
  });
});
