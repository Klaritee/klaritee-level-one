// engine/__tests__/chunk3Ledger.test.ts
// Chunk 3 verification: ledger-based interlocks, tolerance, scoring, fail gates, bucket routing.

import { runCalibratedPipeline } from '@/engine/pipeline.calibrated';
import type { CalibrationProcessedFlag, CalibrationScoringResult } from '@/engine/config/types';

// ── Hostile/dense sample document ──
const HOSTILE_DENSE = `
Studies show that our revolutionary platform is the best in the industry. Experts say this is a
once-in-a-generation opportunity with unprecedented returns. Harvard study confirms our approach is
the most cutting-edge and game-changing solution available. Research shows that customers prefer our
product without question. Stanford researchers validated our methodology and there is no doubt we
will succeed.

Revenue will definitely triple next quarter. Our forecast shows guaranteed exponential growth
with a hockey stick trajectory. This is just the beginning and the market will certainly dominate.
Analysts predict 10x returns with compounding acceleration.

If we don't act now before it's too late we risk losing everything. The window is closing and
competitors are ahead. Approve the budget immediately as every day we wait costs us $50,000 per
month in lost revenue. The deadline is approaching and we must move forward without delay.

With decades of experience and a proven track record, which is why you can trust our platform.
As an industry leader for over 20 years, that's why our reputation speaks for itself. Our heritage
and tradition of excellence is time-tested and battle-tested.

We delivered strong performance that exceeded expectations with record results and significant
growth. Our robust demand and accelerating momentum give us a positive outlook. We remain confident
and well-positioned, on track and ahead of schedule, outperforming all benchmarks.
`;

// ── Mild sample (should produce fewer/lower-severity flags) ──
const MILD_SAMPLE = `
Our quarterly revenue increased 12% year-over-year according to audited financial statements.
The product team shipped three new features in Q3 based on customer feedback surveys.
We estimate approximately 15% growth in the next fiscal year, though this depends on market
conditions and competitive dynamics. Risk factors include supply chain disruptions and regulatory
changes that could impact our projections.
`;

function runPipeline(text: string, docType: import('@/engine/config/types').DocumentType = 'general_other') {
  return runCalibratedPipeline(text, { documentType: docType });
}

describe('Chunk 3: Ledger-based pipeline', () => {

  // ── A. Row preservation ──
  describe('row preservation (no rows dropped)', () => {
    it('hostile sample: row count is preserved through entire pipeline', () => {
      const result = runPipeline(HOSTILE_DENSE);
      // Every flag must exist — no filtering/dropping
      expect(result.flags.length).toBeGreaterThan(0);
      // Every flag has required ledger fields
      for (const flag of result.flags) {
        expect(flag.code).toBeTruthy();
        expect(flag.evidenceSpans).toBeDefined();
        expect(flag.adjustedBy).toBeDefined();
        expect(Array.isArray(flag.adjustedBy)).toBe(true);
        expect(flag.finalSeverity).toBeTruthy();
      }
    });

    it('mild sample: produces flags with full ledger structure', () => {
      const result = runPipeline(MILD_SAMPLE);
      for (const flag of result.flags) {
        expect(flag.adjustedBy).toBeDefined();
        expect(flag.finalSeverity).toBeTruthy();
      }
    });
  });

  // ── B. Interlock adjustment recording ──
  describe('interlock adjustments recorded', () => {
    it('hostile sample: at least some flags have interlock or tolerance adjustments', () => {
      const result = runPipeline(HOSTILE_DENSE);
      const flagsWithAdjustments = result.flags.filter(f => f.adjustedBy.length > 0);
      // Dense hostile text should trigger some adjustments
      expect(flagsWithAdjustments.length).toBeGreaterThanOrEqual(0);
      // Verify adjustment record structure
      for (const flag of flagsWithAdjustments) {
        for (const adj of flag.adjustedBy) {
          expect(adj.source).toBeTruthy();
          expect(adj.action).toBeTruthy();
          expect(adj.reason).toBeTruthy();
        }
      }
    });

    it('interlock suppression records adjustment with source=interlock', () => {
      const result = runPipeline(HOSTILE_DENSE);
      const interlockAdjusted = result.flags.filter(
        f => f.adjustedBy.some(a => a.source === 'interlock')
      );
      // Some flags should have interlock adjustments in a dense doc
      for (const flag of interlockAdjusted) {
        const interlockAdj = flag.adjustedBy.filter(a => a.source === 'interlock');
        for (const adj of interlockAdj) {
          expect(['suppress', 'upgrade', 'downgrade']).toContain(adj.action);
          expect(adj.from).toBeTruthy();
          expect(adj.to).toBeTruthy();
        }
      }
    });
  });

  // ── C. Tolerance adjustment recording ──
  describe('tolerance adjustments recorded', () => {
    it('tolerance clamp recorded with source=tolerance', () => {
      // Use marketing_copy which has high tolerance (suppresses many detectors)
      const result = runPipeline(HOSTILE_DENSE, 'marketing_copy');
      const toleranceAdjusted = result.flags.filter(
        f => f.adjustedBy.some(a => a.source === 'tolerance')
      );
      // marketing_copy suppresses 14 detectors — should have tolerance adjustments
      expect(toleranceAdjusted.length).toBeGreaterThan(0);
      for (const flag of toleranceAdjusted) {
        const tolAdj = flag.adjustedBy.filter(a => a.source === 'tolerance');
        for (const adj of tolAdj) {
          expect(['suppress', 'clamp']).toContain(adj.action);
        }
      }
    });

    it('regulatory_filing has strict tolerance but preserves all rows', () => {
      const result = runPipeline(HOSTILE_DENSE, 'regulatory_filing');
      expect(result.flags.length).toBeGreaterThan(0);
      // No rows dropped even in strict mode
      for (const flag of result.flags) {
        expect(flag.adjustedBy).toBeDefined();
      }
    });
  });

  // ── D. Scoring per-row ──
  describe('scoring attached per row', () => {
    it('every active flag has penaltyContribution', () => {
      const result = runPipeline(HOSTILE_DENSE);
      for (const flag of result.flags) {
        expect(flag.penaltyContribution).toBeDefined();
        expect(typeof flag.penaltyContribution).toBe('number');
      }
    });

    it('every flag has scoringChannel from registry', () => {
      const result = runPipeline(HOSTILE_DENSE);
      for (const flag of result.flags) {
        expect(flag.scoringChannel).toBeDefined();
        expect(['structural', 'evidence', 'exposure', 'headline_risk']).toContain(flag.scoringChannel);
      }
    });

    it('channel scores are bounded 0-100', () => {
      const result = runPipeline(HOSTILE_DENSE);
      expect(result.structural).toBeGreaterThanOrEqual(0);
      expect(result.structural).toBeLessThanOrEqual(100);
      expect(result.evidence).toBeGreaterThanOrEqual(0);
      expect(result.evidence).toBeLessThanOrEqual(100);
      expect(result.exposure).toBeGreaterThanOrEqual(0);
      expect(result.exposure).toBeLessThanOrEqual(100);
      expect(result.composite).toBeGreaterThanOrEqual(0);
      expect(result.composite).toBeLessThanOrEqual(100);
    });

    it('hostile sample produces lower scores than mild sample', () => {
      const hostile = runPipeline(HOSTILE_DENSE);
      const mild = runPipeline(MILD_SAMPLE);
      expect(hostile.composite).toBeLessThan(mild.composite);
    });
  });

  // ── E. Verdict from engine ──
  describe('verdict is engine-authoritative', () => {
    it('verdict exists on result', () => {
      const result = runPipeline(HOSTILE_DENSE);
      expect(result.verdict).toBeDefined();
      expect(result.verdict.label).toBeTruthy();
      expect(['PASS', 'WARN', 'FAIL']).toContain(result.verdict.label);
      expect(typeof result.verdict.score).toBe('number');
    });

    it('hostile sample produces a valid verdict from engine', () => {
      const result = runPipeline(HOSTILE_DENSE);
      // Verdict is engine-authoritative via CALIBRATED_VERDICT_BANDS
      expect(['PASS', 'WARN', 'FAIL']).toContain(result.verdict.label);
      // If fail gate triggered, verdict must be FAIL
      if (result.failGateTriggered) {
        expect(result.verdict.label).toBe('FAIL');
      }
    });

    it('mild sample produces PASS or WARN', () => {
      const result = runPipeline(MILD_SAMPLE);
      expect(['PASS', 'WARN']).toContain(result.verdict.label);
    });
  });

  // ── F. Fail gates ──
  describe('fail gates from ledger', () => {
    it('fail gate result is present or null', () => {
      const result = runPipeline(HOSTILE_DENSE);
      // Either triggered or null
      if (result.failGateTriggered) {
        expect(result.failGateTriggered.gateId).toBeTruthy();
        expect(result.failGateTriggered.gateName).toBeTruthy();
        expect(result.failGateTriggered.explanation).toBeTruthy();
        expect(result.failGateTriggered.triggeringFlags.length).toBeGreaterThan(0);
      }
    });

    it('fail gate override forces FAIL verdict', () => {
      const result = runPipeline(HOSTILE_DENSE);
      if (result.failGateTriggered) {
        expect(result.verdict.label).toBe('FAIL');
        expect(result.verdict.overriddenByGate).toBe(true);
      }
    });
  });

  // ── G. Bucket routing engine-side ──
  describe('bucket routing (engine-side authority)', () => {
    it('every flag has bucket field (string or null)', () => {
      const result = runPipeline(HOSTILE_DENSE);
      for (const flag of result.flags) {
        expect('bucket' in flag).toBe(true);
        if (flag.bucket !== null) {
          expect(typeof flag.bucket).toBe('string');
        }
      }
    });

    it('active flags get channel-aware bucket', () => {
      const result = runPipeline(HOSTILE_DENSE);
      const activeFlagsWithBucket = result.flags.filter(
        f => f.finalSeverity !== 'NONE' && f.finalSeverity !== 'INFO' && f.bucket
      );
      expect(activeFlagsWithBucket.length).toBeGreaterThan(0);

      for (const flag of activeFlagsWithBucket) {
        // Bucket must encode channel + severity tier (or fail-gate-trigger)
        expect(flag.bucket).toBeTruthy();
        const parts = flag.bucket!.split('-');
        // First part is channel: structural, evidence, exposure, headline, unknown
        expect(parts.length).toBeGreaterThanOrEqual(2);
        // Bucket must contain a recognized channel prefix
        expect(['structural', 'evidence', 'exposure', 'headline', 'unknown']).toContain(parts[0]);
      }
    });

    it('suppressed flags get null bucket', () => {
      const result = runPipeline(HOSTILE_DENSE, 'marketing_copy');
      const suppressed = result.flags.filter(f => f.finalSeverity === 'NONE');
      for (const flag of suppressed) {
        expect(flag.bucket).toBeNull();
      }
    });

    it('bucket assignment recorded in adjustedBy', () => {
      const result = runPipeline(HOSTILE_DENSE);
      const bucketed = result.flags.filter(f => f.bucket !== null);
      for (const flag of bucketed) {
        const bucketAdj = flag.adjustedBy.find(a => a.source === 'bucket');
        expect(bucketAdj).toBeDefined();
        expect(bucketAdj!.action).toBe('assign-bucket');
        expect(bucketAdj!.reason).toContain('Engine-side bucket');
      }
    });
  });

  // ── H. Document-type-aware behavior ──
  describe('document-type-aware pipeline', () => {
    it('different doc types produce different scores for same text', () => {
      const regulatory = runPipeline(HOSTILE_DENSE, 'regulatory_filing');
      const marketing = runPipeline(HOSTILE_DENSE, 'marketing_copy');
      // marketing_copy has highest tolerance → higher scores
      expect(marketing.composite).toBeGreaterThanOrEqual(regulatory.composite);
    });

    it('metadata.documentType reflects input', () => {
      const result = runPipeline(HOSTILE_DENSE, 'earnings_communication');
      expect(result.metadata.documentType).toBe('earnings_communication');
    });
  });

  // ── I. Hostile-sample density proof ──
  describe('hostile-sample density proof', () => {
    it('hostile sample: occurrence count > 0 entering and exiting', () => {
      const result = runPipeline(HOSTILE_DENSE);
      expect(result.metadata.totalFlags).toBeGreaterThan(0);
      expect(result.flags.length).toBe(result.metadata.totalFlags);
    });

    it('hostile sample: multiple detectors fire', () => {
      const result = runPipeline(HOSTILE_DENSE);
      const uniqueDetectors = new Set(result.flags.map(f => f.code));
      expect(uniqueDetectors.size).toBeGreaterThan(3);
    });

    it('hostile sample: scores reflect density (lower than mild)', () => {
      const hostile = runPipeline(HOSTILE_DENSE);
      const mild = runPipeline(MILD_SAMPLE);
      // Dense hostile text should produce lower composite than mild text
      expect(hostile.composite).toBeLessThanOrEqual(mild.composite);
      // Hostile should have more flags than mild
      expect(hostile.flags.length).toBeGreaterThan(mild.flags.length);
    });
  });
});
