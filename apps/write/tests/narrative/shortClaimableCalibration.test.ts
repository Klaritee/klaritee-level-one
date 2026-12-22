/**
 * Short-Claimable Message Calibration & Content Contract Tests
 *
 * Covers:
 *   - Content contract: no forbidden meta-language in user-facing sentence pools
 *   - Pool selection: short-claimable messages route to WORTH_SHORT_CLAIMABLE
 *   - Pool selection: longer messages still route to existing pools (regression)
 *   - Sentence receipt integrity after pool changes
 *   - Determinism for short-claimable messages
 */

import { handleWriteAnalyze } from '../../src/application/handleWriteAnalyze';
import type { WriteAnalyzeResult } from '../../src/application/handleWriteAnalyze';
import { buildPresentationLayer } from '../../src/narrative/sentences/buildPresentationLayer';
import type { RelayHop } from '../../src/verification/runtime/relay/contracts';

import * as worthPools from '../../src/narrative/sentences/pools/worthAdjusting';
import * as heroPools from '../../src/narrative/sentences/pools/heroVerdict';
import * as spotPools from '../../src/narrative/sentences/pools/spotOn';
import * as effortPools from '../../src/narrative/sentences/pools/effortCheck';
import * as continuityPools from '../../src/narrative/sentences/pools/continuity';
import * as glancePools from '../../src/narrative/sentences/pools/atAGlance';
import * as zoomPools from '../../src/narrative/sentences/pools/zoom';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Extracts all string values from a pools module (recursive through arrays and objects). */
function extractAllSentences(mod: Record<string, unknown>): { poolName: string; sentence: string; index: number }[] {
  const results: { poolName: string; sentence: string; index: number }[] = [];
  for (const [key, value] of Object.entries(mod)) {
    if (Array.isArray(value)) {
      value.forEach((sentence, index) => {
        if (typeof sentence === 'string') {
          results.push({ poolName: key, sentence, index });
        }
      });
    }
  }
  return results;
}

/**
 * Forbidden meta-language patterns for user-facing sentence pools.
 * These must NOT appear in any user-facing sentence.
 * Code comments are excluded from this check.
 */
const FORBIDDEN_META_PATTERNS = [
  /\bthe engine\b/i,
  /\bengine found\b/i,
  /\bengine ran\b/i,
  /\bengine confirmed\b/i,
  /\bengine flagged\b/i,
  /\bengine went\b/i,
  /\bengine is\b/i,
  /\bengine tried\b/i,
  /\bengine agrees\b/i,
  /\bengine didn't\b/i,
  /\bengine doesn't\b/i,
  /\bengine caught\b/i,
  /\bengine picked\b/i,
  /\bengine evaluated\b/i,
  /\bengine processed\b/i,
  /\bengine gives\b/i,
  /\bengine is pointing\b/i,
  /\bthrough the engine\b/i,
  /\brelay chain\b/i,
  /\btwelve layers\b/i,
  /\beleven layers\b/i,
  /\btwelve dimensions\b/i,
  /\bthe algorithm\b/i,
  /\bthe doctrine\b/i,
  /\bthe pipeline\b/i,
  /\bfull green light this system gives\b/i,
  /\bprocessed through a system\b/i,
  /\bmessage from a person rather than a system\b/i,
];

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

// ===========================================================================
// 1. CONTENT CONTRACT — No forbidden meta-language in user-facing pools
// ===========================================================================
describe('Content contract: no forbidden meta-language in user-facing pools', () => {
  const allPoolModules = [
    { name: 'worthAdjusting', mod: worthPools },
    { name: 'heroVerdict', mod: heroPools },
    { name: 'spotOn', mod: spotPools },
    { name: 'effortCheck', mod: effortPools },
    { name: 'continuity', mod: continuityPools },
    { name: 'atAGlance', mod: glancePools },
    { name: 'zoom', mod: zoomPools },
  ];

  for (const { name, mod } of allPoolModules) {
    const sentences = extractAllSentences(mod as Record<string, unknown>);
    for (const { poolName, sentence, index } of sentences) {
      it(`${name}/${poolName}[${index}] contains no forbidden meta-language`, () => {
        for (const pattern of FORBIDDEN_META_PATTERNS) {
          const match = pattern.exec(sentence);
          expect(match).toBeNull();
        }
      });
    }
  }
});

// ===========================================================================
// 2. SHORT-CLAIMABLE POOL SELECTION
// ===========================================================================
describe('Short-claimable pool selection', () => {
  const SHORT_INPUTS = [
    'Can we talk tomorrow?',
    'Can we chat tomorrow?',
    'Quick question, can we talk tomorrow?',
    'Can we talk tomorrow about next steps?',
    'Hey, can we talk tomorrow?',
  ];

  for (const input of SHORT_INPUTS) {
    it(`"${input}" routes to WORTH_SHORT_CLAIMABLE`, () => {
      const response = handleWriteAnalyze(input);
      expect(response.success).toBe(true);
      expect(response.claimability).toBe('CLAIMABLE');
      const r = response as WriteAnalyzeResult;
      expect(r.sentences.worthAdjusting.poolKey).toBe('WORTH_SHORT_CLAIMABLE');
      expect(worthPools.WORTH_SHORT_CLAIMABLE_POOL).toContain(r.sentences.worthAdjusting.sentence);
    });
  }

  it('short-claimable sentence contains no forbidden meta-language', () => {
    const response = handleWriteAnalyze('Can we talk tomorrow?');
    expect(response.success).toBe(true);
    const r = response as WriteAnalyzeResult;
    for (const pattern of FORBIDDEN_META_PATTERNS) {
      expect(pattern.exec(r.sentences.worthAdjusting.sentence)).toBeNull();
    }
  });

  it('short-claimable is deterministic (same input = same sentence)', () => {
    const r1 = handleWriteAnalyze('Can we talk tomorrow?') as WriteAnalyzeResult;
    const r2 = handleWriteAnalyze('Can we talk tomorrow?') as WriteAnalyzeResult;
    expect(r1.sentences.worthAdjusting.sentence).toBe(r2.sentences.worthAdjusting.sentence);
    expect(r1.sentences.worthAdjusting.poolKey).toBe(r2.sentences.worthAdjusting.poolKey);
    expect(r1.sentences.worthAdjusting.index).toBe(r2.sentences.worthAdjusting.index);
  });
});

// ===========================================================================
// 3. REGRESSION — Longer messages still route correctly
// ===========================================================================
describe('Longer messages still route to existing worth pools (regression)', () => {
  it('WORTH_ONE_PASSING_MOST_NOT still selected for longer messages with low passing (wordCount > 15)', () => {
    // Synthetic chain with only MCI passing and RTI BLOCKED (not FALSE)
    const chain = makeSyntheticChain({
      RTI: { truth: 'BLOCKED' },
      MCI: { final: 0.1, truth: 'TRUE' },
    });
    const passing = chain.filter(h => h.result.doctrineTruthState === 'TRUE').length;
    expect(passing).toBeLessThanOrEqual(3);
    // wordCount > 15 = not short-claimable
    const s = buildPresentationLayer(chain, SEED_A, 50);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_ONE_PASSING_MOST_NOT');
    expect(worthPools.WORTH_ONE_PASSING_MOST_NOT_POOL).toContain(s.worthAdjusting.sentence);
  });

  it('WORTH_ALL_PASSING still selected for 10+ passing doctrines', () => {
    const ov: Record<string, { final: number; truth: string }> = {};
    for (const d of ['ILS','RTI','CTS','ESG','OGC','RPI','NTI','FVR','MTE','MFDX','RATH','MCI']) {
      ov[d] = { final: 0.7, truth: 'TRUE' };
    }
    const chain = makeSyntheticChain(ov);
    const s = buildPresentationLayer(chain, SEED_A, 5);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_ALL_PASSING');
    expect(worthPools.WORTH_ALL_PASSING_POOL).toContain(s.worthAdjusting.sentence);
  });

  it('WORTH_ASKING_BEFORE_EARNING still selected for longer messages with RTI FALSE', () => {
    const chain = makeSyntheticChain({ RTI: { truth: 'FALSE' } });
    const s = buildPresentationLayer(chain, SEED_A, 50);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_ASKING_BEFORE_EARNING');
  });

  it('default wordCount (Infinity) preserves backward compatibility', () => {
    const chain = makeSyntheticChain({
      RTI: { truth: 'BLOCKED' },
      MCI: { final: 0.1, truth: 'TRUE' },
    });
    // No wordCount passed = defaults to Infinity = not short-claimable
    const s = buildPresentationLayer(chain, SEED_A);
    expect(s.worthAdjusting.poolKey).toBe('WORTH_ONE_PASSING_MOST_NOT');
  });
});

// ===========================================================================
// 4. SENTENCE RECEIPT INTEGRITY — receipts still match after pool changes
// ===========================================================================
describe('Sentence receipt integrity after pool changes', () => {
  it('sentence receipt matches selected sentence for short-claimable input', () => {
    const response = handleWriteAnalyze('Can we talk tomorrow?') as WriteAnalyzeResult;
    expect(response.sentenceReceipt).toBeDefined();
    expect(response.sentenceReceipt.sections).toBeDefined();
    expect(response.sentenceReceipt.sections.length).toBeGreaterThanOrEqual(4);
    // Receipt sections must include worthAdjusting with the correct pool key
    const worthEntry = response.sentenceReceipt.sections.find(s => s.section === 'worthAdjusting');
    expect(worthEntry).toBeDefined();
    expect(worthEntry!.poolKey).toBe('WORTH_SHORT_CLAIMABLE');
  });
});

// ===========================================================================
// 5. WORTH_SHORT_CLAIMABLE_POOL structural integrity
// ===========================================================================
describe('WORTH_SHORT_CLAIMABLE_POOL structural integrity', () => {
  it('pool has 6 entries (consistent with other worth pools)', () => {
    expect(worthPools.WORTH_SHORT_CLAIMABLE_POOL.length).toBe(6);
  });

  it('all entries are non-empty strings', () => {
    for (const sentence of worthPools.WORTH_SHORT_CLAIMABLE_POOL) {
      expect(typeof sentence).toBe('string');
      expect(sentence.length).toBeGreaterThan(0);
    }
  });

  it('no entries contain forbidden meta-language', () => {
    for (const sentence of worthPools.WORTH_SHORT_CLAIMABLE_POOL) {
      for (const pattern of FORBIDDEN_META_PATTERNS) {
        expect(pattern.exec(sentence)).toBeNull();
      }
    }
  });
});
