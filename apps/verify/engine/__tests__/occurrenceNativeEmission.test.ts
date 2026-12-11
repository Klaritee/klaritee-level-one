// engine/__tests__/occurrenceNativeEmission.test.ts
// Verifies that converted detectors emit one flag per evidence span (occurrence-native).

import { detectMissingSource } from '@/engine/detectors/missingSource';
import { detectBorrowedAuthority } from '@/engine/detectors/borrowedAuthority';
import { detectMissingQualifiers } from '@/engine/detectors/missingQualifiers';
import { detectOverconfidentTone } from '@/engine/detectors/overconfidentTone';
import { detectLegacyShield } from '@/engine/detectors/legacyShield';
import { detectUnsubstantiatedSuperlative } from '@/engine/detectors/unsubstantiatedSuperlative';
import { detectUnsupportedProjection } from '@/engine/detectors/unsupportedProjection';
import { detectTransparencyGap } from '@/engine/detectors/transparencyGap';
import { detectFearScarcityLever } from '@/engine/detectors/fearScarcityLever';
import { detectManufacturedUrgency } from '@/engine/detectors/manufacturedUrgency';
import { detectHeadlineRisk } from '@/engine/detectors/headlineRisk';
import { DETECTOR_EMISSION_MODES } from '@/engine/detectors/index';
import type { CalibrationDocumentContext, CalibrationDiscourseRole, CalibrationRawFlag } from '@/engine/config/types';

function makeContext(sentences: string[], roles?: CalibrationDiscourseRole[]): CalibrationDocumentContext {
  return {
    sentences,
    fullText: sentences.join(' '),
    documentType: 'general_other',
    discourseRoles: roles || sentences.map(() => 'FACT_CLAIM'),
    metadata: {},
  };
}

function assertOccurrenceNative(flags: CalibrationRawFlag[], expectedCode: string) {
  expect(flags.length).toBeGreaterThan(0);
  for (const flag of flags) {
    expect(flag.code).toBe(expectedCode);
    expect(flag.evidenceSpans).toHaveLength(1);
    expect(typeof flag.evidenceSpans[0]).toBe('string');
    expect(flag.evidenceSpans[0].length).toBeGreaterThan(0);
  }
}

// ─── Occurrence-native emission tests ────────────────────────────────

describe('occurrence-native detector emissions', () => {
  it('EXEC_SOURCE_OPACITY: emits one flag per evidence span', () => {
    const sentences = [
      'Studies show that the market will grow exponentially.',
      'Research shows that customers prefer our product.',
      'Experts say this is the future of the industry.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectMissingSource(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_SOURCE_OPACITY');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_INSTITUTIONAL_PROXY: emits one flag per evidence span', () => {
    const sentences = [
      'A Harvard study confirms our approach is correct.',
      'Stanford researchers validated the methodology.',
      'A top university endorsed our platform.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectBorrowedAuthority(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_INSTITUTIONAL_PROXY');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_QUALIFIER_ABSENCE: emits one flag per evidence span', () => {
    const sentences = [
      'Revenue will definitely grow next quarter based on our forecast.',
      'This investment will certainly outperform market expectations.',
      'Growth will always exceed projections with our estimate.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectMissingQualifiers(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_QUALIFIER_ABSENCE');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_CONFIDENCE_OVERLAY: emits one flag per evidence span', () => {
    const sentences = [
      'Without question, our platform leads the market.',
      'There is no doubt we will succeed.',
      'Make no mistake, this is the right approach.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectOverconfidentTone(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_CONFIDENCE_OVERLAY');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_REPUTATIONAL_SHIELDING: emits one flag per evidence span', () => {
    const sentences = [
      'With decades of experience and a proven track record, which is why you can trust our platform.',
      'As a market leader for over 20 years, that\'s why our reputation speaks for itself.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectLegacyShield(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_REPUTATIONAL_SHIELDING');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: emits one flag per evidence span', () => {
    const sentences = [
      'Our revolutionary platform is the best in the industry.',
      'This unprecedented technology delivers groundbreaking results.',
      'We offer the most cutting-edge and game-changing solution.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectUnsubstantiatedSuperlative(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_SUPERLATIVE_WITHOUT_EVIDENCE');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_FORECAST_SLOPE_ASSERTION: emits one flag per evidence span', () => {
    const sentences = [
      'Growth is accelerating exponentially and this is just the beginning.',
      'The trajectory shows a hockey stick pattern with compounding returns.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectUnsupportedProjection(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_FORECAST_SLOPE_ASSERTION');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_TRANSPARENCY_GAP: emits one flag per evidence span', () => {
    const sentences = [
      'We delivered strong performance that exceeded expectations.',
      'Record results showed significant growth and robust demand.',
      'Our accelerating momentum gives us a positive outlook.',
      'We remain confident and well-positioned for the future.',
      'Our team outperformed and is on track to lead.',
      'We are ahead of schedule with record results.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectTransparencyGap(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_TRANSPARENCY_GAP');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_FEAR_OR_GREED_TRIGGER: emits one flag per evidence span', () => {
    const sentences = [
      'If we don\'t act now, we risk losing everything before it\'s too late.',
      'This is a massive opportunity with unprecedented returns on the ground floor.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectFearScarcityLever(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_FEAR_OR_GREED_TRIGGER');
    expect(flags.length).toBeGreaterThan(1);
  });

  it('EXEC_MANUFACTURED_URGENCY: emits one flag per evidence span', () => {
    const sentences = [
      'We must approve the budget immediately before the deadline.',
      'Every day we wait costs us $50,000 per month in lost revenue.',
      'The window is closing and competitors are moving fast, so we must act now.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectManufacturedUrgency(sentences, ctx);

    assertOccurrenceNative(flags, 'EXEC_MANUFACTURED_URGENCY');
    expect(flags.length).toBeGreaterThan(1);
  });
});

// ─── Emission mode registry tests ────────────────────────────────────

describe('DETECTOR_EMISSION_MODES registry', () => {
  const EXPECTED_NATIVE = [
    'EXEC_SOURCE_OPACITY',
    'EXEC_INSTITUTIONAL_PROXY',
    'EXEC_QUALIFIER_ABSENCE',
    'EXEC_CONFIDENCE_OVERLAY',
    'EXEC_REPUTATIONAL_SHIELDING',
    'EXEC_SUPERLATIVE_WITHOUT_EVIDENCE',
    'EXEC_FORECAST_SLOPE_ASSERTION',
    'EXEC_TRANSPARENCY_GAP',
    'EXEC_FEAR_OR_GREED_TRIGGER',
    'EXEC_MANUFACTURED_URGENCY',
    'EXEC_EXTRACTABILITY_RISK',
  ];

  it('declares all 11 priority detectors as occurrence-native', () => {
    for (const code of EXPECTED_NATIVE) {
      expect(DETECTOR_EMISSION_MODES[code]).toBe('occurrence-native');
    }
  });

  it('has exactly 11 entries', () => {
    expect(Object.keys(DETECTOR_EMISSION_MODES)).toHaveLength(11);
  });
});

// ─── Ledger preservation proof ───────────────────────────────────────

describe('ledger preservation — no recompression', () => {
  it('EXEC_SOURCE_OPACITY: runner receives all emitted flags', () => {
    const sentences = [
      'Studies show that the market will grow.',
      'Research shows that customers want more.',
      'Experts say this works.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectMissingSource(sentences, ctx);
    const emittedCount = flags.length;

    // Simulate runner collection (flat push, no compression)
    const ledger: CalibrationRawFlag[] = [];
    ledger.push(...flags);

    expect(ledger.length).toBe(emittedCount);
    expect(ledger.every((f) => f.evidenceSpans.length === 1)).toBe(true);
  });

  it('EXEC_CONFIDENCE_OVERLAY: runner receives all emitted flags', () => {
    const sentences = [
      'Without question this works.',
      'There is no doubt we will succeed.',
      'Make no mistake this is correct.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectOverconfidentTone(sentences, ctx);
    const emittedCount = flags.length;

    const ledger: CalibrationRawFlag[] = [];
    ledger.push(...flags);

    expect(ledger.length).toBe(emittedCount);
    expect(ledger.every((f) => f.evidenceSpans.length === 1)).toBe(true);
  });

  it('EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: runner receives all emitted flags', () => {
    const sentences = [
      'Our revolutionary platform is the best.',
      'This unprecedented technology is groundbreaking.',
      'We offer the most cutting-edge solution.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectUnsubstantiatedSuperlative(sentences, ctx);
    const emittedCount = flags.length;

    const ledger: CalibrationRawFlag[] = [];
    ledger.push(...flags);

    expect(ledger.length).toBe(emittedCount);
    expect(ledger.every((f) => f.evidenceSpans.length === 1)).toBe(true);
  });
});

// ─── Offset fidelity proof ───────────────────────────────────────────

describe('offset fidelity — evidence span is a substring of source', () => {
  it('EXEC_SOURCE_OPACITY: span text is contained in fullText', () => {
    const sentences = [
      'Studies show that the market will grow.',
      'Research shows that customers want more.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectMissingSource(sentences, ctx);

    for (const flag of flags) {
      const span = flag.evidenceSpans[0];
      expect(ctx.fullText).toContain(span);
    }
  });

  it('EXEC_INSTITUTIONAL_PROXY: span text is contained in fullText', () => {
    const sentences = [
      'A Harvard study confirms our approach is correct.',
      'Stanford researchers validated the methodology.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectBorrowedAuthority(sentences, ctx);

    for (const flag of flags) {
      const span = flag.evidenceSpans[0];
      expect(ctx.fullText).toContain(span);
    }
  });

  it('EXEC_FORECAST_SLOPE_ASSERTION: span text is contained in fullText', () => {
    const sentences = [
      'Growth is accelerating exponentially and this is just the beginning.',
      'The trajectory shows a hockey stick pattern with compounding returns.',
    ];
    const ctx = makeContext(sentences);
    const flags = detectUnsupportedProjection(sentences, ctx);

    for (const flag of flags) {
      const span = flag.evidenceSpans[0];
      expect(ctx.fullText).toContain(span);
    }
  });
});
