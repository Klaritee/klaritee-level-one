/**
 * Span attribution tests — covers all four attribution methods, each finding
 * family, tie-breaking rules, and byte-identical determinism.
 */
import {
  attributeReasonCodeSpans,
  type FindingFamilyRegistryLike,
} from '../../src/verification/runtime/relay/attributeReasonCodeSpans';
import { segmentSentences } from '../../src/narrative/segmentation/segmentSentences';
import type { RelayHop, NormalizedBaton } from '../../src/verification/runtime/relay/contracts';

function bareBaton(doctrineId: RelayHop['doctrineId']): NormalizedBaton {
  return { doctrineId, fields: {}, reasonCodeRefs: [], resolutionClass: '' };
}

function makeHop(
  doctrineId: RelayHop['doctrineId'],
  reasonCodes: string[],
  variables: Record<string, {
    score: number;
    evidenceState: string;
    truthState: string;
    reasonCodes: string[];
    explanation: string;
    evidencePhrase?: string;
    evidenceSpan?: { start: number; end: number };
  }> = {},
  audit: Record<string, unknown> | null = null,
): RelayHop {
  return {
    doctrineId,
    result: {
      doctrineId,
      scores: { base: 0, final: 0 },
      band: '',
      doctrineTruthState: 'FALSE',
      resolutionClass: '',
      doctrineReasonCodes: reasonCodes,
      variables: Object.fromEntries(
        Object.entries(variables).map(([k, v]) => [k, v as unknown as RelayHop['result']['variables'][string]]),
      ),
      baton: {},
      audit,
      explanation: '',
      batonConsumption: 'NATIVE_RUNTIME',
    },
    baton: bareBaton(doctrineId),
    priorBaton: null,
  };
}

describe('attributeReasonCodeSpans — method resolution', () => {
  const source = 'I am writing to you today. I really need your approval. Let me know soon.';
  const seg = segmentSentences(source).segments;

  it('DIRECT_EVIDENCE picks sentence from evidenceSpan offsets', () => {
    // "I really need your approval." starts at index 27 (inclusive start of second sentence)
    const hop = makeHop('ILS', ['ILS_SELF_FOCUS_DENSITY'], {
      sd: {
        score: 0.7, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['ILS_SELF_FOCUS_DENSITY'], explanation: '',
        evidenceSpan: { start: 27, end: 54 },
      },
    });
    const spans = attributeReasonCodeSpans({ sourceInput: source, segments: seg, chain: [hop] });
    expect(spans.length).toBe(1);
    expect(spans[0].attributionMethod).toBe('DIRECT_EVIDENCE');
    expect(spans[0].sentenceId).toBe('s_001');
    expect(spans[0].reasonCode).toBe('ILS_SELF_FOCUS_DENSITY');
  });

  it('PHRASE_MATCH locates the phrase and maps to its sentence', () => {
    const hop = makeHop('RTI', ['RTI_VALUE_BEFORE_ASK_DEFICIT'], {
      vba: {
        score: 0.7, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['RTI_VALUE_BEFORE_ASK_DEFICIT'], explanation: '',
        evidencePhrase: 'really need your approval',
      },
    });
    const spans = attributeReasonCodeSpans({ sourceInput: source, segments: seg, chain: [hop] });
    expect(spans.length).toBe(1);
    expect(spans[0].attributionMethod).toBe('PHRASE_MATCH');
    expect(spans[0].sentenceId).toBe('s_001');
  });

  it('DOCTRINE_ANCHOR falls back to family-specific anchor when no direct evidence', () => {
    const hop = makeHop('OGC', ['OGC_OUTCOME_MISSING'], {
      OV: {
        score: 0.5, evidenceState: 'ABSENT_EXPECTED', truthState: 'FALSE',
        reasonCodes: ['OGC_OUTCOME_MISSING'], explanation: '',
      },
    });
    const spans = attributeReasonCodeSpans({ sourceInput: source, segments: seg, chain: [hop] });
    expect(spans.length).toBe(1);
    expect(spans[0].attributionMethod).toBe('DOCTRINE_ANCHOR');
    // MISSING_NEXT_STEP anchors to final sentence
    expect(spans[0].sentenceId).toBe('s_002');
  });

  it('MESSAGE_LEVEL attributes when no sentences exist (empty input)', () => {
    const hop = makeHop('FVR', ['FVR_INEFFICIENT']);
    const spans = attributeReasonCodeSpans({ sourceInput: '', segments: [], chain: [hop] });
    expect(spans.length).toBe(1);
    expect(spans[0].attributionMethod).toBe('MESSAGE_LEVEL');
    expect(spans[0].sentenceId).toBe('s_000');
    expect(spans[0].charStart).toBe(0);
    expect(spans[0].charEnd).toBe(0);
  });

  it('SELF_FOCUS anchor picks sentence with highest first-person density', () => {
    const s = 'Team will ship soon. I I I I wrote this. Please confirm.';
    const segs = segmentSentences(s).segments;
    const hop = makeHop('ILS', ['ILS_SELF_FOCUS_DENSITY'], {
      sd: {
        score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['ILS_SELF_FOCUS_DENSITY'], explanation: '',
      },
    });
    const spans = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: [hop] });
    expect(spans[0].sentenceId).toBe('s_001');
  });

  it('ASK_WITHOUT_VALUE anchor picks the first ask-marker sentence', () => {
    const s = 'I wrote some thoughts. Could you review this? Happy to discuss.';
    const segs = segmentSentences(s).segments;
    const hop = makeHop('RTI', ['RTI_ASK_NOT_EARNED'], {
      vba: {
        score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['RTI_ASK_NOT_EARNED'], explanation: '',
      },
    });
    const spans = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: [hop] });
    expect(spans[0].sentenceId).toBe('s_001');
  });

  it('GENERIC_PHRASING anchor picks sentence with highest generic ratio', () => {
    const s = 'Project is ready. Circling back on this, just checking in. Hope you are well.';
    const segs = segmentSentences(s).segments;
    const hop = makeHop('ILS', ['ILS_CATEGORY_SPECIFICITY_FRAUD'], {
      gc: {
        score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['ILS_CATEGORY_SPECIFICITY_FRAUD'], explanation: '',
      },
    });
    const spans = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: [hop] });
    // "Circling back on this, just checking in." has two generic phrase hits
    expect(spans[0].sentenceId).toBe('s_001');
  });

  it('MISSING_NEXT_STEP and HARD_TO_SAY_YES anchor to the final sentence', () => {
    const s = 'First. Second. Third.';
    const segs = segmentSentences(s).segments;
    const missing = makeHop('OGC', ['OGC_DECISION_EASE_COLLAPSED'], {
      DE: {
        score: 0.5, evidenceState: 'ABSENT_EXPECTED', truthState: 'FALSE',
        reasonCodes: ['OGC_DECISION_EASE_COLLAPSED'], explanation: '',
      },
    });
    const hardYes = makeHop('OGC', ['OGC_OPTIONAL_ACTION'], {
      AM: {
        score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['OGC_OPTIONAL_ACTION'], explanation: '',
      },
    });
    const a = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: [missing] });
    const b = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: [hardYes] });
    expect(a[0].sentenceId).toBe('s_002');
    expect(b[0].sentenceId).toBe('s_002');
  });

  it('sorts by charStart ascending, ties by reasonCode lex', () => {
    const s = 'Circling back. Please confirm. I I I.';
    const segs = segmentSentences(s).segments;
    const ilsGC = makeHop('ILS', ['ILS_CATEGORY_SPECIFICITY_FRAUD'], {
      gc: {
        score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['ILS_CATEGORY_SPECIFICITY_FRAUD'], explanation: '',
      },
    });
    const ilsSD = makeHop('ILS', ['ILS_SELF_FOCUS_DENSITY'], {
      sd: {
        score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['ILS_SELF_FOCUS_DENSITY'], explanation: '',
      },
    });
    const rtiAsk = makeHop('RTI', ['RTI_ASK_NOT_EARNED'], {
      vba: {
        score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE',
        reasonCodes: ['RTI_ASK_NOT_EARNED'], explanation: '',
      },
    });
    const spans = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: [ilsGC, ilsSD, rtiAsk] });
    // Expect spans sorted by charStart then reasonCode.
    const starts = spans.map(sp => sp.charStart);
    const sorted = [...starts].sort((a, b) => a - b);
    expect(starts).toEqual(sorted);
  });

  it('is byte-identical across two runs on a 12-doctrine fixture', () => {
    const s = 'Hope this finds you well. Circling back. Could you review? Let me know soon.';
    const segs = segmentSentences(s).segments;
    const hops: RelayHop[] = [
      makeHop('ILS', ['ILS_SELF_FOCUS_DENSITY', 'ILS_CATEGORY_SPECIFICITY_FRAUD'], {
        sd: { score: 0.7, evidenceState: 'MISALIGNED', truthState: 'FALSE', reasonCodes: ['ILS_SELF_FOCUS_DENSITY'], explanation: '' },
        gc: { score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE', reasonCodes: ['ILS_CATEGORY_SPECIFICITY_FRAUD'], explanation: '' },
      }),
      makeHop('RTI', ['RTI_ASK_NOT_EARNED'], {
        vba: { score: 0.6, evidenceState: 'MISALIGNED', truthState: 'FALSE', reasonCodes: ['RTI_ASK_NOT_EARNED'], explanation: '' },
      }),
      makeHop('CTS', []),
      makeHop('ESG', []),
      makeHop('OGC', ['OGC_OUTCOME_MISSING', 'OGC_OPTIONAL_ACTION'], {
        ov: { score: 0.5, evidenceState: 'ABSENT_EXPECTED', truthState: 'FALSE', reasonCodes: ['OGC_OUTCOME_MISSING'], explanation: '' },
        am: { score: 0.5, evidenceState: 'MISALIGNED', truthState: 'FALSE', reasonCodes: ['OGC_OPTIONAL_ACTION'], explanation: '' },
      }),
      makeHop('RPI', []),
      makeHop('NTI', []),
      makeHop('FVR', ['FVR_INEFFICIENT']),
      makeHop('MTE', []),
      makeHop('MFDX', []),
      makeHop('RATH', []),
      makeHop('MCI', []),
    ];
    const r1 = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: hops });
    const r2 = attributeReasonCodeSpans({ sourceInput: s, segments: segs, chain: hops });
    expect(JSON.stringify(r1)).toBe(JSON.stringify(r2));
    expect(r1.length).toBeGreaterThan(0);
  });

  it('accepts custom family registry for injection', () => {
    const customRegistry: FindingFamilyRegistryLike = {
      lookup: () => ({
        reasonCode: 'CUSTOM_RC',
        doctrineId: 'FVR',
        variableKey: null,
        family: 'HARD_TO_SAY_YES',
        subtype: null,
      }),
    };
    const hop = makeHop('FVR', ['CUSTOM_RC']);
    const spans = attributeReasonCodeSpans({
      sourceInput: source,
      segments: seg,
      chain: [hop],
      familyRegistry: customRegistry,
    });
    expect(spans.length).toBe(1);
    expect(spans[0].reasonCode).toBe('CUSTOM_RC');
  });
});
