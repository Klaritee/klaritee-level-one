/**
 * Exhaustive branch coverage for severity tier computation.
 */
import {
  computeSeverityTier,
  bandFVRRatio,
} from '../../src/verification/runtime/relay/computeSeverityTier';
import type {
  EvidenceState,
  DoctrineTruthState,
} from '../../src/verification/runtime/relay/computeSeverityTier';
import type { FindingFamily } from '../../src/narrative/findings/findingFamilyRegistry';

const ALL_FAMILIES: FindingFamily[] = [
  'SELF_FOCUS',
  'ASK_WITHOUT_VALUE',
  'GENERIC_PHRASING',
  'MISSING_NEXT_STEP',
  'HARD_TO_SAY_YES',
];

describe('computeSeverityTier — deterministic branch coverage', () => {
  it('BLOCKED truth state always returns HARD', () => {
    for (const family of ALL_FAMILIES) {
      for (const es of ['PRESENT', 'MISALIGNED', 'FRAGMENTED', 'ABSENT_EXPECTED'] as EvidenceState[]) {
        const tier = computeSeverityTier({
          variableScore: 0.0,
          evidenceState: es,
          truthState: 'BLOCKED',
          findingFamily: family,
        });
        expect(tier).toBe('HARD');
      }
    }
  });

  it('FALSE + ABSENT_EXPECTED → HARD', () => {
    expect(computeSeverityTier({
      variableScore: 0,
      evidenceState: 'ABSENT_EXPECTED',
      truthState: 'FALSE',
      findingFamily: 'SELF_FOCUS',
    })).toBe('HARD');
  });

  it('FALSE + MISALIGNED with score >= 0.60 → HARD', () => {
    expect(computeSeverityTier({
      variableScore: 0.60,
      evidenceState: 'MISALIGNED',
      truthState: 'FALSE',
      findingFamily: 'ASK_WITHOUT_VALUE',
    })).toBe('HARD');
    expect(computeSeverityTier({
      variableScore: 0.99,
      evidenceState: 'MISALIGNED',
      truthState: 'FALSE',
      findingFamily: 'ASK_WITHOUT_VALUE',
    })).toBe('HARD');
  });

  it('FALSE + MISALIGNED with 0.30 <= score < 0.60 → MEDIUM', () => {
    expect(computeSeverityTier({
      variableScore: 0.30,
      evidenceState: 'MISALIGNED',
      truthState: 'FALSE',
      findingFamily: 'GENERIC_PHRASING',
    })).toBe('MEDIUM');
    expect(computeSeverityTier({
      variableScore: 0.599,
      evidenceState: 'MISALIGNED',
      truthState: 'FALSE',
      findingFamily: 'GENERIC_PHRASING',
    })).toBe('MEDIUM');
  });

  it('FALSE + MISALIGNED with score < 0.30 → SOFT (default)', () => {
    expect(computeSeverityTier({
      variableScore: 0.29,
      evidenceState: 'MISALIGNED',
      truthState: 'FALSE',
      findingFamily: 'MISSING_NEXT_STEP',
    })).toBe('SOFT');
  });

  it('FALSE + FRAGMENTED → MEDIUM', () => {
    expect(computeSeverityTier({
      variableScore: 0.55,
      evidenceState: 'FRAGMENTED',
      truthState: 'FALSE',
      findingFamily: 'HARD_TO_SAY_YES',
    })).toBe('MEDIUM');
  });

  it('FALSE + PRESENT → SOFT', () => {
    expect(computeSeverityTier({
      variableScore: 0.99,
      evidenceState: 'PRESENT',
      truthState: 'FALSE',
      findingFamily: 'SELF_FOCUS',
    })).toBe('SOFT');
  });

  it('TRUE + MISALIGNED → SOFT', () => {
    expect(computeSeverityTier({
      variableScore: 0.7,
      evidenceState: 'MISALIGNED',
      truthState: 'TRUE',
      findingFamily: 'GENERIC_PHRASING',
    })).toBe('SOFT');
  });

  it('TRUE + FRAGMENTED → SOFT', () => {
    expect(computeSeverityTier({
      variableScore: 0.8,
      evidenceState: 'FRAGMENTED',
      truthState: 'TRUE',
      findingFamily: 'ASK_WITHOUT_VALUE',
    })).toBe('SOFT');
  });

  it('unmatched combination returns SOFT default', () => {
    expect(computeSeverityTier({
      variableScore: 0.5,
      evidenceState: 'SUPPRESSED',
      truthState: 'TRUE',
      findingFamily: 'MISSING_NEXT_STEP',
    })).toBe('SOFT');
  });

  describe('bandFVRRatio — FVR_INEFFICIENT normalization', () => {
    it('ratio of 1.0 maps to 0.0', () => {
      expect(bandFVRRatio(1.0)).toBe(0);
    });
    it('ratio of 1.5 maps to 1.0 (clamped)', () => {
      expect(bandFVRRatio(1.5)).toBe(1.0);
    });
    it('ratio of 1.32 maps to 0.64', () => {
      const banded = bandFVRRatio(1.32);
      expect(Math.abs(banded - 0.64) < 1e-9).toBe(true);
    });
    it('ratio below 1 clamps to 0', () => {
      expect(bandFVRRatio(0.5)).toBe(0);
    });
    it('banded score paired with HARD_TO_SAY_YES + FALSE MISALIGNED raises to HARD at >= 0.60', () => {
      const ratio = 1.32;
      const banded = bandFVRRatio(ratio);
      const tier = computeSeverityTier({
        variableScore: banded,
        evidenceState: 'MISALIGNED',
        truthState: 'FALSE',
        findingFamily: 'HARD_TO_SAY_YES',
      });
      expect(tier).toBe('HARD');
    });
  });

  describe('determinism', () => {
    const truthStates: DoctrineTruthState[] = ['TRUE', 'FALSE', 'BLOCKED'];
    const evidenceStates: EvidenceState[] = [
      'PRESENT',
      'ABSENT_EXPECTED',
      'ABSENT_ACCEPTABLE',
      'MISALIGNED',
      'SUPPRESSED',
      'FRAGMENTED',
      'CONFLICTING',
      'INSUFFICIENT_SCOPE',
    ];

    it('same inputs always produce the same tier across 100 invocations', () => {
      for (const ts of truthStates) {
        for (const es of evidenceStates) {
          for (const s of [0.0, 0.29, 0.30, 0.59, 0.60, 1.0]) {
            const first = computeSeverityTier({
              variableScore: s,
              evidenceState: es,
              truthState: ts,
              findingFamily: 'SELF_FOCUS',
            });
            for (let i = 0; i < 10; i++) {
              const t = computeSeverityTier({
                variableScore: s,
                evidenceState: es,
                truthState: ts,
                findingFamily: 'SELF_FOCUS',
              });
              expect(t).toBe(first);
            }
          }
        }
      }
    });
  });
});
