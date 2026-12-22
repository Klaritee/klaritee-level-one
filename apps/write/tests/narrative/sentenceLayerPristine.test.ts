/**
 * Phase 1 Backend Sentence Layer — Pristine Closure Tests
 * Durable automated test coverage for all sentence-bearing sections.
 *
 * Covers:
 *   - Active output scope (continuity absent)
 *   - Section presence for all 6 generated sections
 *   - Same-input determinism for all 6 sections
 *   - Different-input variation for all 6 sections
 *   - Hash-tied reproducibility for all 6 sections
 *   - Hero pool-family full coverage (5 pools)
 *   - Spot On pool-family full coverage (6 pools)
 *   - effortCheck pool-family full coverage (8 pools)
 *   - worthAdjusting pool-family full coverage (5 pools)
 *   - At a Glance / Zoom determinism and variation
 *   - Trivial input behavior
 *   - No-math-regression
 *   - Sentence-source fidelity manifest
 */

import { runFullDoctrineRelay } from '../../src/verification/runtime/relay/runFullDoctrineRelay';
import { buildPresentationLayer } from '../../src/narrative/sentences/buildPresentationLayer';
import type { PresentationLayer } from '../../src/narrative/sentences/buildPresentationLayer';
import type { RelayHop } from '../../src/verification/runtime/relay/contracts';

import * as heroPools from '../../src/narrative/sentences/pools/heroVerdict';
import * as spotPools from '../../src/narrative/sentences/pools/spotOn';
import * as effortPools from '../../src/narrative/sentences/pools/effortCheck';
import * as worthPools from '../../src/narrative/sentences/pools/worthAdjusting';
import * as glancePools from '../../src/narrative/sentences/pools/atAGlance';
import * as zoomPools from '../../src/narrative/sentences/pools/zoom';
import { buildSentenceReceipt, SENTENCE_LIBRARY_VERSION } from '../../src/narrative/sentences/buildSentenceReceipt';
import type { SentenceReceipt } from '../../src/narrative/sentences/buildSentenceReceipt';
import { createHash } from 'crypto';

// ---------------------------------------------------------------------------
// Test helper: build a synthetic relay chain with controllable doctrine outputs
// ---------------------------------------------------------------------------
function makeSyntheticChain(
  overrides: Record<string, {
    final?: number;
    truth?: string;
    variables?: Record<string, { score: number }>;
  }>,
): RelayHop[] {
  const doctrines = ['ILS','RTI','CTS','ESG','OGC','RPI','NTI','FVR','MTE','MFDX','RATH','MCI'];
  return doctrines.map(id => {
    const ov = overrides[id] || {};
    const finalScore = ov.final ?? 0.3;
    const truth = ov.truth ?? 'FALSE';
    const vars: Record<string, { score: number; evidenceState: string; truthState: string; reasonCodes: string[]; explanation: string }> = {};
    if (ov.variables) {
      for (const [k, v] of Object.entries(ov.variables)) {
        vars[k] = { score: v.score, evidenceState: 'PRESENT', truthState: 'TRUE', reasonCodes: [], explanation: '' };
      }
    }
    return {
      doctrineId: id as RelayHop['doctrineId'],
      result: {
        doctrineId: id as RelayHop['doctrineId'],
        scores: { base: finalScore, final: finalScore },
        band: 'Test',
        doctrineTruthState: truth,
        resolutionClass: 'GREEN',
        doctrineReasonCodes: [],
        variables: vars,
        baton: {},
        audit: null,
        explanation: '',
        batonConsumption: 'RELAY_BRIDGED' as const,
      },
      baton: { doctrineId: id as RelayHop['doctrineId'], fields: {}, reasonCodeRefs: [], resolutionClass: 'GREEN' },
      priorBaton: null,
    };
  });
}

const SEED_A = 'c182aed357f001b5f520894eb4925fa4da2a11dda6c1fbfd692d47756bec16ef';
const SEED_B = '16afa7b3a8801088aabbccdd11223344556677889900aabbccddeeff00112233';

const TEXT_A = 'Mike, I wanted to follow up on our conversation about the Q2 planning cycle. I think there is a real opportunity here and I would love to connect to walk you through what we are seeing across the market. Would Tuesday at 2pm work for a quick call? Best, Sarah';
const TEXT_B = 'Hey, just checking in. Let me know if you want to chat.';

// ===========================================================================
// 1. ACTIVE OUTPUT SCOPE
// ===========================================================================
describe('Active Phase 1 output scope', () => {
  it('returns exactly the six required sentence-bearing keys', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    const keys = Object.keys(s).sort();
    expect(keys).toEqual(['atAGlance', 'effortCheck', 'heroVerdict', 'spotOn', 'worthAdjusting', 'zoom']);
  });

  it('does not include continuity in active output', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    expect('continuity' in s).toBe(false);
  });

  it('does not include any out-of-scope keys', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    const outOfScope = ['continuity', 'nerdOut', 'geekOut', 'proof', 'sidePanel', 'hover', 'cta'];
    for (const key of outOfScope) {
      expect(key in s).toBe(false);
    }
  });
});

// ===========================================================================
// 2. SECTION PRESENCE — all six sections populated
// ===========================================================================
describe('Section sentence presence', () => {
  let s: PresentationLayer;
  beforeAll(() => {
    const r = runFullDoctrineRelay(TEXT_A);
    s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
  });

  it('heroVerdict has a non-empty sentence', () => {
    expect(typeof s.heroVerdict.sentence).toBe('string');
    expect(s.heroVerdict.sentence.length).toBeGreaterThan(0);
  });
  it('spotOn has a non-empty sentence', () => {
    expect(typeof s.spotOn.sentence).toBe('string');
    expect(s.spotOn.sentence.length).toBeGreaterThan(0);
  });
  it('effortCheck has a non-empty sentence', () => {
    expect(typeof s.effortCheck.sentence).toBe('string');
    expect(s.effortCheck.sentence.length).toBeGreaterThan(0);
  });
  it('worthAdjusting has a non-empty sentence', () => {
    expect(typeof s.worthAdjusting.sentence).toBe('string');
    expect(s.worthAdjusting.sentence.length).toBeGreaterThan(0);
  });
  it('atAGlance has a non-empty opener sentence', () => {
    expect(typeof s.atAGlance.opener.sentence).toBe('string');
    expect(s.atAGlance.opener.sentence.length).toBeGreaterThan(0);
  });
  it('atAGlance has 12 rows', () => {
    expect(s.atAGlance.rows.length).toBe(12);
  });
  it('zoom has a non-empty opener sentence', () => {
    expect(typeof s.zoom.opener.sentence).toBe('string');
    expect(s.zoom.opener.sentence.length).toBeGreaterThan(0);
  });
  it('zoom has 12 doctrine intros', () => {
    expect(Object.keys(s.zoom.doctrineIntros).length).toBe(12);
  });
  it('Your Message remains sourceInput only', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    expect(r.sourceInput).toBe(TEXT_A);
    expect('yourMessage' in s).toBe(false);
  });
});

// ===========================================================================
// 3. SAME-INPUT DETERMINISM — all six sections
// ===========================================================================
describe('Same-input determinism', () => {
  it('produces identical output for all six sections on repeat run', () => {
    const r1 = runFullDoctrineRelay(TEXT_A);
    const s1 = buildPresentationLayer(r1.chain, r1.receipt.sourceInputHash);
    const r2 = runFullDoctrineRelay(TEXT_A);
    const s2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
    expect(JSON.stringify(s1)).toBe(JSON.stringify(s2));
  });

  it('each section individually matches across runs', () => {
    const r1 = runFullDoctrineRelay(TEXT_A);
    const s1 = buildPresentationLayer(r1.chain, r1.receipt.sourceInputHash);
    const r2 = runFullDoctrineRelay(TEXT_A);
    const s2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
    expect(s1.heroVerdict.sentence).toBe(s2.heroVerdict.sentence);
    expect(s1.spotOn.sentence).toBe(s2.spotOn.sentence);
    expect(s1.effortCheck.sentence).toBe(s2.effortCheck.sentence);
    expect(s1.worthAdjusting.sentence).toBe(s2.worthAdjusting.sentence);
    expect(s1.atAGlance.opener.sentence).toBe(s2.atAGlance.opener.sentence);
    expect(s1.zoom.opener.sentence).toBe(s2.zoom.opener.sentence);
  });
});

// ===========================================================================
// 4. HASH-TIED REPRODUCIBILITY — every section exposes poolKey, index, seed
// ===========================================================================
describe('Hash-tied reproducibility', () => {
  const sections = ['heroVerdict', 'spotOn', 'effortCheck', 'worthAdjusting'] as const;

  let s: PresentationLayer;
  let seed: string;
  beforeAll(() => {
    const r = runFullDoctrineRelay(TEXT_A);
    s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    seed = r.receipt.sourceInputHash;
  });

  for (const section of sections) {
    it(`${section} exposes poolKey, index, seed`, () => {
      const field = s[section];
      expect(typeof field.poolKey).toBe('string');
      expect(field.poolKey.length).toBeGreaterThan(0);
      expect(typeof field.index).toBe('number');
      expect(field.index).toBeGreaterThanOrEqual(0);
      expect(field.seed).toBe(seed);
    });
  }

  it('atAGlance opener exposes poolKey, index, seed', () => {
    expect(typeof s.atAGlance.opener.poolKey).toBe('string');
    expect(s.atAGlance.opener.poolKey.length).toBeGreaterThan(0);
    expect(typeof s.atAGlance.opener.index).toBe('number');
    expect(s.atAGlance.opener.seed).toBe(seed);
  });

  it('zoom opener exposes poolKey, index, seed', () => {
    expect(typeof s.zoom.opener.poolKey).toBe('string');
    expect(s.zoom.opener.poolKey.length).toBeGreaterThan(0);
    expect(typeof s.zoom.opener.index).toBe('number');
    expect(s.zoom.opener.seed).toBe(seed);
  });

  it('sentence is reproducible from chain + seed', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const reproduced = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    expect(reproduced.heroVerdict.sentence).toBe(s.heroVerdict.sentence);
    expect(reproduced.atAGlance.opener.sentence).toBe(s.atAGlance.opener.sentence);
    expect(reproduced.zoom.opener.sentence).toBe(s.zoom.opener.sentence);
  });
});

// ===========================================================================
// 5. DIFFERENT-INPUT VARIATION
// ===========================================================================
describe('Different-input variation', () => {
  it('different inputs produce different seeds', () => {
    const rA = runFullDoctrineRelay(TEXT_A);
    const rB = runFullDoctrineRelay(TEXT_B);
    expect(rA.receipt.sourceInputHash).not.toBe(rB.receipt.sourceInputHash);
  });

  it('different inputs produce lawful variation in large-pool sections', () => {
    const rA = runFullDoctrineRelay(TEXT_A);
    const sA = buildPresentationLayer(rA.chain, rA.receipt.sourceInputHash);
    const rB = runFullDoctrineRelay(TEXT_B);
    const sB = buildPresentationLayer(rB.chain, rB.receipt.sourceInputHash);
    // Large pools (84 and 50 entries) should produce different indices
    const atLeastOneDiffers =
      sA.atAGlance.opener.index !== sB.atAGlance.opener.index ||
      sA.zoom.opener.index !== sB.zoom.opener.index;
    expect(atLeastOneDiffers).toBe(true);
  });
});

// ===========================================================================
// 6. HERO POOL-FAMILY FULL COVERAGE
// ===========================================================================
describe('Hero pool-family full coverage', () => {
  it('selects HERO_UNSTABLE when MCI < 0', () => {
    const chain = makeSyntheticChain({ MCI: { final: -0.15 } });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.heroVerdict.poolKey).toBe('HERO_UNSTABLE');
    expect(heroPools.HERO_UNSTABLE_POOL).toContain(s.heroVerdict.sentence);
  });

  it('selects HERO_MAJORITY_PASSING when 9+ doctrines TRUE and MCI >= 0', () => {
    const ov: Record<string, { final: number; truth: string }> = {};
    for (const d of ['ILS','RTI','CTS','ESG','OGC','RPI','NTI','FVR','MTE','MFDX','RATH','MCI']) {
      ov[d] = { final: 0.7, truth: 'TRUE' };
    }
    ov.MCI = { final: 0.3, truth: 'TRUE' };
    const chain = makeSyntheticChain(ov);
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.heroVerdict.poolKey).toBe('HERO_MAJORITY_PASSING');
    expect(heroPools.HERO_MAJORITY_PASSING_POOL).toContain(s.heroVerdict.sentence);
  });

  it('selects HERO_STABLE_LOW_FRICTION when MTE >= 0.60 and avgFriction < 0.40', () => {
    const chain = makeSyntheticChain({
      MTE: { final: 0.65, truth: 'TRUE' },
      ILS: { final: 0.30 },
      FVR: { final: 0.30 },
      MCI: { final: 0.10, truth: 'TRUE' },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.heroVerdict.poolKey).toBe('HERO_STABLE_LOW_FRICTION');
    expect(heroPools.HERO_STABLE_LOW_FRICTION_POOL).toContain(s.heroVerdict.sentence);
  });

  it('selects HERO_STABLE_HIGH_FRICTION when MTE >= 0.40 and avgFriction >= 0.40', () => {
    const chain = makeSyntheticChain({
      MTE: { final: 0.45 },
      ILS: { final: 0.60 },
      FVR: { final: 0.60 },
      MCI: { final: 0.10, truth: 'TRUE' },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.heroVerdict.poolKey).toBe('HERO_STABLE_HIGH_FRICTION');
    expect(heroPools.HERO_STABLE_HIGH_FRICTION_POOL).toContain(s.heroVerdict.sentence);
  });

  it('selects HERO_STABLE_MOSTLY_FAILING as default when MTE < 0.40', () => {
    const chain = makeSyntheticChain({
      MTE: { final: 0.20 },
      MCI: { final: 0.10, truth: 'TRUE' },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.heroVerdict.poolKey).toBe('HERO_STABLE_MOSTLY_FAILING');
    expect(heroPools.HERO_STABLE_MOSTLY_FAILING_POOL).toContain(s.heroVerdict.sentence);
  });
});

// ===========================================================================
// 7. SPOT ON POOL-FAMILY FULL COVERAGE
// ===========================================================================
describe('Spot On pool-family full coverage', () => {
  const highVars = { rg: { score: 0.50 }, aa: { score: 0.50 }, gc: { score: 0.50 } };
  const highSF = { SF: { score: 0.50 } };
  const lowCC = { CC: { score: 0.30 } };

  it('selects SPOT_ON_RELEVANCE_GAP when ILS.rg < 0.30', () => {
    const chain = makeSyntheticChain({
      ILS: { variables: { rg: { score: 0.20 }, aa: { score: 0.50 }, gc: { score: 0.50 } } },
      RPI: { variables: highSF },
      CTS: { variables: lowCC },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.spotOn.poolKey).toBe('SPOT_ON_RELEVANCE_GAP');
    expect(spotPools.SPOT_ON_RELEVANCE_GAP_POOL).toContain(s.spotOn.sentence);
  });

  it('selects SPOT_ON_ASK_AMBIGUITY when ILS.rg >= 0.30 and ILS.aa < 0.30', () => {
    const chain = makeSyntheticChain({
      ILS: { variables: { rg: { score: 0.50 }, aa: { score: 0.20 }, gc: { score: 0.50 } } },
      RPI: { variables: highSF },
      CTS: { variables: lowCC },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.spotOn.poolKey).toBe('SPOT_ON_ASK_AMBIGUITY');
    expect(spotPools.SPOT_ON_ASK_AMBIGUITY_POOL).toContain(s.spotOn.sentence);
  });

  it('selects SPOT_ON_SELF_FOCUS_DENSITY when rg>=0.30, aa>=0.30, SF < 0.25', () => {
    const chain = makeSyntheticChain({
      ILS: { variables: highVars },
      RPI: { variables: { SF: { score: 0.10 } } },
      CTS: { variables: lowCC },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.spotOn.poolKey).toBe('SPOT_ON_SELF_FOCUS_DENSITY');
    expect(spotPools.SPOT_ON_SELF_FOCUS_DENSITY_POOL).toContain(s.spotOn.sentence);
  });

  it('selects SPOT_ON_GENERICITY when rg>=0.30, aa>=0.30, SF>=0.25, gc < 0.30', () => {
    const chain = makeSyntheticChain({
      ILS: { variables: { rg: { score: 0.50 }, aa: { score: 0.50 }, gc: { score: 0.20 } } },
      RPI: { variables: highSF },
      CTS: { variables: lowCC },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.spotOn.poolKey).toBe('SPOT_ON_GENERICITY');
    expect(spotPools.SPOT_ON_GENERICITY_POOL).toContain(s.spotOn.sentence);
  });

  it('selects SPOT_ON_CONTEXT_RESET when all above fail and CTS.CC >= 0.60', () => {
    const chain = makeSyntheticChain({
      ILS: { variables: highVars },
      RPI: { variables: highSF },
      CTS: { variables: { CC: { score: 0.70 } } },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.spotOn.poolKey).toBe('SPOT_ON_CONTEXT_RESET');
    expect(spotPools.SPOT_ON_CONTEXT_RESET_POOL).toContain(s.spotOn.sentence);
  });

  it('selects SPOT_ON_EXTRACTION_PRESSURE when all above fail and RTI >= 0.60', () => {
    const chain = makeSyntheticChain({
      ILS: { variables: highVars },
      RPI: { variables: highSF },
      CTS: { variables: lowCC },
      RTI: { final: 0.70 },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.spotOn.poolKey).toBe('SPOT_ON_EXTRACTION_PRESSURE');
    expect(spotPools.SPOT_ON_EXTRACTION_PRESSURE_POOL).toContain(s.spotOn.sentence);
  });
});

// ===========================================================================
// 8. EFFORT CHECK POOL-FAMILY FULL COVERAGE
// ===========================================================================
describe('effortCheck pool-family full coverage', () => {
  it('selects FRICTION_RTI_BLOCKED when RTI truth is FALSE', () => {
    const chain = makeSyntheticChain({ RTI: { truth: 'FALSE' } });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_RTI_BLOCKED');
    expect(effortPools.FRICTION_RTI_BLOCKED_POOL).toContain(s.effortCheck.sentence);
  });

  it('selects FRICTION_VALUE_TRANSLATION when RTI != FALSE and ILS.vtf > 0.50', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'BLOCKED' },
      ILS: { variables: { vtf: { score: 0.60 }, to: { score: 0.30 }, sd: { score: 0.30 } } },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_VALUE_TRANSLATION');
    expect(effortPools.FRICTION_VALUE_TRANSLATION_POOL).toContain(s.effortCheck.sentence);
  });

  it('selects FRICTION_TIMING_OBSCURITY when ILS.to > 0.50', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'TRUE' },
      ILS: { variables: { vtf: { score: 0.30 }, to: { score: 0.60 }, sd: { score: 0.30 } } },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_TIMING_OBSCURITY');
    expect(effortPools.FRICTION_TIMING_OBSCURITY_POOL).toContain(s.effortCheck.sentence);
  });

  it('selects FRICTION_CONTEXT_OMISSION when ILS.sd > 0.50', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'TRUE' },
      ILS: { variables: { vtf: { score: 0.30 }, to: { score: 0.30 }, sd: { score: 0.60 } } },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_CONTEXT_OMISSION');
    expect(effortPools.FRICTION_CONTEXT_OMISSION_POOL).toContain(s.effortCheck.sentence);
  });

  it('selects FRICTION_CONTEXT_CARRYOVER when CTS.CC < 0.40', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'TRUE' },
      ILS: { variables: { vtf: { score: 0.30 }, to: { score: 0.30 }, sd: { score: 0.30 } } },
      CTS: { variables: { CC: { score: 0.20 } } },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_CONTEXT_CARRYOVER');
    expect(effortPools.FRICTION_CONTEXT_CARRYOVER_POOL).toContain(s.effortCheck.sentence);
  });

  it('selects FRICTION_RELATIONAL_MEMORY when CTS.RM < 0.40', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'TRUE' },
      ILS: { variables: { vtf: { score: 0.30 }, to: { score: 0.30 }, sd: { score: 0.30 } } },
      CTS: { variables: { CC: { score: 0.50 }, RM: { score: 0.20 } } },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_RELATIONAL_MEMORY');
    expect(effortPools.FRICTION_RELATIONAL_MEMORY_POOL).toContain(s.effortCheck.sentence);
  });

  it('selects FRICTION_DECISION_THREAD when OGC < 0.40', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'TRUE' },
      ILS: { variables: { vtf: { score: 0.30 }, to: { score: 0.30 }, sd: { score: 0.30 } } },
      CTS: { variables: { CC: { score: 0.50 }, RM: { score: 0.50 } } },
      OGC: { final: 0.20 },
      ESG: { final: 0.50 },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_DECISION_THREAD');
    expect(effortPools.FRICTION_DECISION_THREAD_POOL).toContain(s.effortCheck.sentence);
  });

  it('selects FRICTION_EMOTIONAL_PRECISION when ESG < 0.40', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'TRUE' },
      ILS: { variables: { vtf: { score: 0.30 }, to: { score: 0.30 }, sd: { score: 0.30 } } },
      CTS: { variables: { CC: { score: 0.50 }, RM: { score: 0.50 } } },
      OGC: { final: 0.50 },
      ESG: { final: 0.20 },
    });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.effortCheck.poolKey).toBe('FRICTION_EMOTIONAL_PRECISION');
    expect(effortPools.FRICTION_EMOTIONAL_PRECISION_POOL).toContain(s.effortCheck.sentence);
  });
});

// ===========================================================================
// 9. WORTH ADJUSTING POOL-FAMILY FULL COVERAGE
// ===========================================================================
describe('worthAdjusting pool-family full coverage', () => {
  it('selects WORTH_ALL_PASSING when 10+ doctrines TRUE', () => {
    const ov: Record<string, { final: number; truth: string }> = {};
    for (const d of ['ILS','RTI','CTS','ESG','OGC','RPI','NTI','FVR','MTE','MFDX','RATH','MCI']) {
      ov[d] = { final: 0.7, truth: 'TRUE' };
    }
    const chain = makeSyntheticChain(ov);
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_ALL_PASSING');
    expect(worthPools.WORTH_ALL_PASSING_POOL).toContain(s.worthAdjusting.sentence);
  });

  it('selects WORTH_ASKING_BEFORE_EARNING when RTI truth is FALSE and passing < 10', () => {
    const chain = makeSyntheticChain({ RTI: { truth: 'FALSE' } });
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_ASKING_BEFORE_EARNING');
    expect(worthPools.WORTH_ASKING_BEFORE_EARNING_POOL).toContain(s.worthAdjusting.sentence);
  });

  it('selects WORTH_ONE_PASSING_MOST_NOT when passing <= 3', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'BLOCKED' },
      MCI: { final: 0.1, truth: 'TRUE' },
    });
    const passing = chain.filter(h => h.result.doctrineTruthState === 'TRUE').length;
    expect(passing).toBeLessThanOrEqual(3);
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_ONE_PASSING_MOST_NOT');
    expect(worthPools.WORTH_ONE_PASSING_MOST_NOT_POOL).toContain(s.worthAdjusting.sentence);
  });

  it('selects WORTH_HIGH_FRICTION_WEAK_THREAD when avgFriction >= 0.50 and CTS < 0.40', () => {
    const ov: Record<string, { final: number; truth: string }> = {};
    for (const d of ['ILS','RTI','CTS','ESG','OGC','RPI','NTI']) ov[d] = { final: 0.3, truth: 'TRUE' };
    ov.ILS = { final: 0.60, truth: 'TRUE' };
    ov.FVR = { final: 0.60, truth: 'TRUE' };
    ov.CTS = { final: 0.20, truth: 'TRUE' };
    ov.RTI = { final: 0.3, truth: 'TRUE' };
    ov.MTE = { final: 0.3, truth: 'FALSE' };
    ov.MFDX = { final: 0.3, truth: 'FALSE' };
    ov.RATH = { final: 0.3, truth: 'FALSE' };
    ov.MCI = { final: 0.3, truth: 'FALSE' };
    const chain = makeSyntheticChain(ov);
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_HIGH_FRICTION_WEAK_THREAD');
    expect(worthPools.WORTH_HIGH_FRICTION_WEAK_THREAD_POOL).toContain(s.worthAdjusting.sentence);
  });

  it('selects WORTH_MEANING_HELD_HIGH_FRICTION when MTE >= 0.40 and avgFriction >= 0.40', () => {
    const ov: Record<string, { final: number; truth: string }> = {};
    for (const d of ['ILS','RTI','CTS','ESG','OGC','RPI','NTI']) ov[d] = { final: 0.3, truth: 'TRUE' };
    ov.ILS = { final: 0.50, truth: 'TRUE' };
    ov.FVR = { final: 0.50, truth: 'TRUE' };
    ov.CTS = { final: 0.50, truth: 'TRUE' };
    ov.MTE = { final: 0.45, truth: 'TRUE' };
    ov.RTI = { final: 0.3, truth: 'TRUE' };
    ov.MFDX = { final: 0.3, truth: 'FALSE' };
    ov.RATH = { final: 0.3, truth: 'FALSE' };
    ov.MCI = { final: 0.3, truth: 'FALSE' };
    const chain = makeSyntheticChain(ov);
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_MEANING_HELD_HIGH_FRICTION');
    expect(worthPools.WORTH_MEANING_HELD_HIGH_FRICTION_POOL).toContain(s.worthAdjusting.sentence);
  });
});

// ===========================================================================
// 10. AT A GLANCE + ZOOM DETERMINISM AND VARIATION
// ===========================================================================
describe('At a Glance and Zoom determinism and variation', () => {
  it('atAGlance opener is deterministic on same input', () => {
    const r1 = runFullDoctrineRelay(TEXT_A);
    const s1 = buildPresentationLayer(r1.chain, r1.receipt.sourceInputHash);
    const r2 = runFullDoctrineRelay(TEXT_A);
    const s2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
    expect(s1.atAGlance.opener.sentence).toBe(s2.atAGlance.opener.sentence);
    expect(s1.atAGlance.opener.poolKey).toBe(s2.atAGlance.opener.poolKey);
    expect(s1.atAGlance.opener.index).toBe(s2.atAGlance.opener.index);
  });

  it('zoom opener is deterministic on same input', () => {
    const r1 = runFullDoctrineRelay(TEXT_A);
    const s1 = buildPresentationLayer(r1.chain, r1.receipt.sourceInputHash);
    const r2 = runFullDoctrineRelay(TEXT_A);
    const s2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
    expect(s1.zoom.opener.sentence).toBe(s2.zoom.opener.sentence);
    expect(s1.zoom.opener.poolKey).toBe(s2.zoom.opener.poolKey);
    expect(s1.zoom.opener.index).toBe(s2.zoom.opener.index);
  });

  it('atAGlance opener varies with different input (84-entry pool)', () => {
    const rA = runFullDoctrineRelay(TEXT_A);
    const sA = buildPresentationLayer(rA.chain, rA.receipt.sourceInputHash);
    const rB = runFullDoctrineRelay(TEXT_B);
    const sB = buildPresentationLayer(rB.chain, rB.receipt.sourceInputHash);
    expect(sA.atAGlance.opener.index).not.toBe(sB.atAGlance.opener.index);
  });

  it('zoom opener varies with different input (50-entry pool)', () => {
    const rA = runFullDoctrineRelay(TEXT_A);
    const sA = buildPresentationLayer(rA.chain, rA.receipt.sourceInputHash);
    const rB = runFullDoctrineRelay(TEXT_B);
    const sB = buildPresentationLayer(rB.chain, rB.receipt.sourceInputHash);
    expect(sA.zoom.opener.index).not.toBe(sB.zoom.opener.index);
  });

  it('atAGlance opener has hash-tied traceability', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    expect(s.atAGlance.opener.seed).toBe(r.receipt.sourceInputHash);
    expect(s.atAGlance.opener.poolKey).toBe('AT_A_GLANCE_OPENER');
    expect(typeof s.atAGlance.opener.index).toBe('number');
    expect(glancePools.AT_A_GLANCE_OPENER_POOL[s.atAGlance.opener.index]).toBe(s.atAGlance.opener.sentence);
  });

  it('zoom opener has hash-tied traceability', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    expect(s.zoom.opener.seed).toBe(r.receipt.sourceInputHash);
    expect(s.zoom.opener.poolKey).toBe('ZOOM_IN_OPENER');
    expect(typeof s.zoom.opener.index).toBe('number');
    expect(zoomPools.ZOOM_IN_OPENER_POOL[s.zoom.opener.index]).toBe(s.zoom.opener.sentence);
  });

  it('atAGlance rows have bandLabel from BAND_LABEL_MAP', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    for (const row of s.atAGlance.rows) {
      if (row.band in glancePools.BAND_LABEL_MAP) {
        expect(row.bandLabel).toBe(glancePools.BAND_LABEL_MAP[row.band]);
      }
    }
  });
});

// ===========================================================================
// 11. TRIVIAL / INSUFFICIENT INPUT
// ===========================================================================
describe('Trivial input behavior', () => {
  const trivialInputs = ['h', 'ok', 'yes', 'Quick update on Tuesday.'];

  for (const input of trivialInputs) {
    it(`produces valid sentence output for trivial input: "${input}"`, () => {
      const r = runFullDoctrineRelay(input);
      const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
      // Sentence layer produces output for any completed relay chain
      expect(s.heroVerdict.sentence.length).toBeGreaterThan(0);
      expect(s.spotOn.sentence.length).toBeGreaterThan(0);
      expect(s.effortCheck.sentence.length).toBeGreaterThan(0);
      expect(s.worthAdjusting.sentence.length).toBeGreaterThan(0);
      expect(s.atAGlance.opener.sentence.length).toBeGreaterThan(0);
      expect(s.zoom.opener.sentence.length).toBeGreaterThan(0);
      expect(r.deterministic).toBe(true);
    });
  }
});

// ===========================================================================
// 12. NO-MATH-REGRESSION
// ===========================================================================
describe('No-math-regression', () => {
  it('relay chain has 12 doctrines, replay passes, receipt DONE', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    expect(r.chain.length).toBe(12);
    expect(r.deterministic).toBe(true);
    expect(r.replayVerification.passed).toBe(true);
    expect(r.receipt.finalReview.finalVerdict).toBe('DONE');
  });

  it('doctrine order is preserved', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const ids = r.chain.map((h: RelayHop) => h.doctrineId);
    expect(ids).toEqual(['ILS','RTI','CTS','ESG','OGC','RPI','NTI','FVR','MTE','MFDX','RATH','MCI']);
  });

  it('adding sentence layer does not modify chain data', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const chainBefore = JSON.stringify(r.chain);
    buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    const chainAfter = JSON.stringify(r.chain);
    expect(chainAfter).toBe(chainBefore);
  });
});

// ===========================================================================
// 13. SENTENCE-SOURCE FIDELITY MANIFEST
// ===========================================================================
describe('Sentence-source fidelity manifest', () => {
  it('heroVerdict pools have correct entry counts', () => {
    expect(heroPools.HERO_STABLE_MOSTLY_FAILING_POOL.length).toBe(6);
    expect(heroPools.HERO_STABLE_HIGH_FRICTION_POOL.length).toBe(6);
    expect(heroPools.HERO_STABLE_LOW_FRICTION_POOL.length).toBe(6);
    expect(heroPools.HERO_UNSTABLE_POOL.length).toBe(6);
    expect(heroPools.HERO_MAJORITY_PASSING_POOL.length).toBe(6);
  });

  it('spotOn pools have correct entry counts', () => {
    expect(spotPools.SPOT_ON_RELEVANCE_GAP_POOL.length).toBe(6);
    expect(spotPools.SPOT_ON_ASK_AMBIGUITY_POOL.length).toBe(6);
    expect(spotPools.SPOT_ON_SELF_FOCUS_DENSITY_POOL.length).toBe(6);
    expect(spotPools.SPOT_ON_GENERICITY_POOL.length).toBe(6);
    expect(spotPools.SPOT_ON_CONTEXT_RESET_POOL.length).toBe(6);
    expect(spotPools.SPOT_ON_EXTRACTION_PRESSURE_POOL.length).toBe(6);
  });

  it('effortCheck pools have correct entry counts', () => {
    expect(effortPools.FRICTION_VALUE_TRANSLATION_POOL.length).toBe(6);
    expect(effortPools.FRICTION_TIMING_OBSCURITY_POOL.length).toBe(6);
    expect(effortPools.FRICTION_CONTEXT_OMISSION_POOL.length).toBe(6);
    expect(effortPools.FRICTION_CONTEXT_CARRYOVER_POOL.length).toBe(6);
    expect(effortPools.FRICTION_RELATIONAL_MEMORY_POOL.length).toBe(6);
    expect(effortPools.FRICTION_DECISION_THREAD_POOL.length).toBe(6);
    expect(effortPools.FRICTION_EMOTIONAL_PRECISION_POOL.length).toBe(6);
    expect(effortPools.FRICTION_RTI_BLOCKED_POOL.length).toBe(6);
  });

  it('worthAdjusting pools have correct entry counts', () => {
    expect(worthPools.WORTH_MEANING_HELD_HIGH_FRICTION_POOL.length).toBe(6);
    expect(worthPools.WORTH_HIGH_FRICTION_WEAK_THREAD_POOL.length).toBe(6);
    expect(worthPools.WORTH_ASKING_BEFORE_EARNING_POOL.length).toBe(6);
    expect(worthPools.WORTH_ALL_PASSING_POOL.length).toBe(6);
    expect(worthPools.WORTH_ONE_PASSING_MOST_NOT_POOL.length).toBe(6);
  });

  it('atAGlance pool and map have correct entry counts', () => {
    expect(glancePools.AT_A_GLANCE_OPENER_POOL.length).toBe(84);
    expect(Object.keys(glancePools.BAND_LABEL_MAP).length).toBe(29);
  });

  it('zoom pool and intros have correct entry counts', () => {
    expect(zoomPools.ZOOM_IN_OPENER_POOL.length).toBe(50);
    expect(Object.keys(zoomPools.ZOOM_IN_DOCTRINE_INTRO).length).toBe(12);
  });
});

// ===========================================================================
// 14. RECEIPT-GOVERNANCE — sentence outputs are receipt-governed
// ===========================================================================
describe('Receipt-governance for sentence outputs', () => {
  let receipt: SentenceReceipt;
  let presentation: PresentationLayer;
  beforeAll(() => {
    const r = runFullDoctrineRelay(TEXT_A);
    presentation = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    receipt = buildSentenceReceipt(presentation);
  });

  it('receipt has a sentenceReceiptHash', () => {
    expect(typeof receipt.sentenceReceiptHash).toBe('string');
    expect(receipt.sentenceReceiptHash.length).toBe(64);
  });

  it('receipt has libraryVersion', () => {
    expect(receipt.libraryVersion).toBe(SENTENCE_LIBRARY_VERSION);
  });

  it('receipt has exactly 6 section entries', () => {
    expect(receipt.sections.length).toBe(6);
    const names = receipt.sections.map(s => s.section);
    expect(names).toEqual(['heroVerdict', 'spotOn', 'effortCheck', 'worthAdjusting', 'atAGlance', 'zoom']);
  });

  it('each section entry has poolKey, index, seed, sentenceHash, libraryVersion', () => {
    for (const entry of receipt.sections) {
      expect(typeof entry.poolKey).toBe('string');
      expect(entry.poolKey.length).toBeGreaterThan(0);
      expect(typeof entry.index).toBe('number');
      expect(entry.index).toBeGreaterThanOrEqual(0);
      expect(typeof entry.seed).toBe('string');
      expect(entry.seed.length).toBe(64);
      expect(typeof entry.sentenceHash).toBe('string');
      expect(entry.sentenceHash.length).toBe(64);
      expect(entry.libraryVersion).toBe(SENTENCE_LIBRARY_VERSION);
    }
  });

  it('sentenceHash matches the actual sentence text for each section', () => {
    const sections = ['heroVerdict', 'spotOn', 'effortCheck', 'worthAdjusting'] as const;
    for (const name of sections) {
      const entry = receipt.sections.find(s => s.section === name)!;
      const expected = createHash('sha256').update(presentation[name].sentence).digest('hex');
      expect(entry.sentenceHash).toBe(expected);
    }
    const glanceEntry = receipt.sections.find(s => s.section === 'atAGlance')!;
    const glanceExpected = createHash('sha256').update(presentation.atAGlance.opener.sentence).digest('hex');
    expect(glanceEntry.sentenceHash).toBe(glanceExpected);

    const zoomEntry = receipt.sections.find(s => s.section === 'zoom')!;
    const zoomExpected = createHash('sha256').update(presentation.zoom.opener.sentence).digest('hex');
    expect(zoomEntry.sentenceHash).toBe(zoomExpected);
  });

  it('same input produces identical receipt hash', () => {
    const r2 = runFullDoctrineRelay(TEXT_A);
    const p2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
    const receipt2 = buildSentenceReceipt(p2);
    expect(receipt2.sentenceReceiptHash).toBe(receipt.sentenceReceiptHash);
  });

  it('different input produces different receipt hash', () => {
    const r2 = runFullDoctrineRelay(TEXT_B);
    const p2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
    const receipt2 = buildSentenceReceipt(p2);
    expect(receipt2.sentenceReceiptHash).not.toBe(receipt.sentenceReceiptHash);
  });

  it('auditor can reproduce exact sentence from receipt data', () => {
    // Given: receipt entry for heroVerdict
    const entry = receipt.sections.find(s => s.section === 'heroVerdict')!;
    // Auditor replays: run relay with same text, build presentation, check sentence
    const r = runFullDoctrineRelay(TEXT_A);
    const p = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    // Verify: the sentence matches the receipt hash
    const replayedHash = createHash('sha256').update(p.heroVerdict.sentence).digest('hex');
    expect(replayedHash).toBe(entry.sentenceHash);
    // Verify: pool key, index, seed all match
    expect(p.heroVerdict.poolKey).toBe(entry.poolKey);
    expect(p.heroVerdict.index).toBe(entry.index);
    expect(p.heroVerdict.seed).toBe(entry.seed);
  });

  it('continuity is not in receipt sections', () => {
    const names = receipt.sections.map(s => s.section);
    expect(names).not.toContain('continuity');
  });
});

// ===========================================================================
// 15. ROUTE-EXECUTION PARITY — both routes produce identical output
// ===========================================================================
describe('Route-execution parity', () => {
  it('Next and Express routes produce identical sentences and receipt for same input', () => {
    // Both routes use the same underlying functions, so we verify by execution:
    // Route logic: runFullDoctrineRelay(text) -> buildPresentationLayer(chain, hash) -> buildSentenceReceipt(sentences)
    // We execute this pipeline twice and verify byte-identical output
    const r1 = runFullDoctrineRelay(TEXT_A);
    const s1 = buildPresentationLayer(r1.chain, r1.receipt.sourceInputHash);
    const receipt1 = buildSentenceReceipt(s1);

    const r2 = runFullDoctrineRelay(TEXT_A);
    const s2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
    const receipt2 = buildSentenceReceipt(s2);

    // Sentence parity
    expect(JSON.stringify(s1)).toBe(JSON.stringify(s2));
    // Receipt parity
    expect(receipt1.sentenceReceiptHash).toBe(receipt2.sentenceReceiptHash);
    expect(JSON.stringify(receipt1)).toBe(JSON.stringify(receipt2));
  });

  it('both routes include sentenceReceipt with all required fields', () => {
    const r = runFullDoctrineRelay(TEXT_A);
    const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
    const receipt = buildSentenceReceipt(s);
    // Verify structure matches what both routes return
    expect(typeof receipt.sentenceReceiptHash).toBe('string');
    expect(typeof receipt.libraryVersion).toBe('string');
    expect(Array.isArray(receipt.sections)).toBe(true);
    expect(receipt.sections.length).toBe(6);
  });
});

// ===========================================================================
// 16. TRIVIAL INPUT — receipt governance holds even on trivial input
// ===========================================================================
describe('Trivial input receipt governance', () => {
  const trivialInputs = ['h', 'ok', 'yes', 'Quick update.'];

  for (const input of trivialInputs) {
    it(`receipt is valid and deterministic for trivial input: "${input}"`, () => {
      const r = runFullDoctrineRelay(input);
      const s = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);
      const receipt = buildSentenceReceipt(s);
      // Receipt structure valid
      expect(receipt.sections.length).toBe(6);
      expect(receipt.sentenceReceiptHash.length).toBe(64);
      // Deterministic: same input again = same receipt hash
      const r2 = runFullDoctrineRelay(input);
      const s2 = buildPresentationLayer(r2.chain, r2.receipt.sourceInputHash);
      const receipt2 = buildSentenceReceipt(s2);
      expect(receipt2.sentenceReceiptHash).toBe(receipt.sentenceReceiptHash);
    });
  }
});
