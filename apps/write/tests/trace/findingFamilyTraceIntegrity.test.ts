/**
 * Trace-integrity test for finding-family attributions.
 *
 * Verifies:
 *   - Forward chain produces attributions in canonical doctrine order.
 *   - Backward trace does not re-run attribution (no duplication/alteration).
 *   - Replay verification re-runs the forward relay and produces byte-identical
 *     findingFamilyAttributions at every hop.
 *   - Every attribution's span.sentenceId exists in the segmentation result.
 *   - Every attribution's severityTier matches the deterministic computation.
 *   - Every attribution's sentenceTemplate.sentence matches the library verbatim.
 */
import { runFullDoctrineRelay } from '../../src/verification/runtime/relay/runFullDoctrineRelay';
import { runForwardReplay } from '../../src/verification/runtime/relay/runForwardReplay';
import { segmentSentences } from '../../src/narrative/segmentation/segmentSentences';
import { computeSeverityTier, bandFVRRatio } from '../../src/verification/runtime/relay/computeSeverityTier';
import type { EvidenceState, DoctrineTruthState } from '../../src/verification/runtime/relay/computeSeverityTier';
import {
  FINDING_FAMILY_SENTENCES,
} from '../../src/narrative/sentences/findingFamilyLibrary';

const INPUT_ALL_FAMILIES =
  'I wanted to reach out and see if you could review the attached. Let me know when you get a chance.';

const DOCTRINE_ORDER = ['ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI'];

describe('finding-family trace integrity', () => {
  it('forward chain doctrine order is canonical', () => {
    const r = runFullDoctrineRelay(INPUT_ALL_FAMILIES);
    const ids = r.chain.map(h => h.doctrineId);
    expect(ids).toEqual(DOCTRINE_ORDER);
  });

  it('backward trace does not contain or duplicate attributions', () => {
    const r = runFullDoctrineRelay(INPUT_ALL_FAMILIES);
    const serialized = JSON.stringify(r.backwardTrace);
    expect(serialized.includes('findingFamilyAttribution')).toBe(false);
    expect(serialized.includes('sentenceTemplate')).toBe(false);
    expect(serialized.includes('severityTier')).toBe(false);
  });

  it('replay produces byte-identical findingFamilyAttributions per hop', () => {
    const r = runFullDoctrineRelay(INPUT_ALL_FAMILIES);
    const replay = runForwardReplay(INPUT_ALL_FAMILIES);
    expect(replay.chain.length).toBe(r.chain.length);
    for (let i = 0; i < r.chain.length; i++) {
      const original = JSON.stringify(r.chain[i].result.findingFamilyAttributions ?? []);
      const replayed = JSON.stringify(replay.chain[i].result.findingFamilyAttributions ?? []);
      expect(original).toBe(replayed);
    }
  });

  it("every attribution's sentenceId exists in segmentation and offsets match", () => {
    const r = runFullDoctrineRelay(INPUT_ALL_FAMILIES);
    const seg = segmentSentences(INPUT_ALL_FAMILIES);
    const byId = new Map(seg.segments.map(s => [s.sentenceId, s]));

    for (const hop of r.chain) {
      for (const attr of hop.result.findingFamilyAttributions ?? []) {
        if (attr.span.attributionMethod === 'MESSAGE_LEVEL') continue;
        const seg2 = byId.get(attr.span.sentenceId);
        expect(seg2).toBeDefined();
        expect(attr.span.charStart).toBe(seg2!.start);
        expect(attr.span.charEnd).toBe(seg2!.end);
      }
    }
  });

  it("every attribution's severityTier matches the deterministic compute rules", () => {
    const r = runFullDoctrineRelay(INPUT_ALL_FAMILIES);
    for (const hop of r.chain) {
      for (const attr of hop.result.findingFamilyAttributions ?? []) {
        const expected = computeSeverityTier({
          variableScore: attr.severityTierReason.variableScore,
          evidenceState: attr.severityTierReason.evidenceState as EvidenceState,
          truthState: attr.severityTierReason.truthState as DoctrineTruthState,
          findingFamily: attr.findingFamily,
        });
        expect(attr.severityTier).toBe(expected);
      }
    }
  });

  it("every attribution's sentenceTemplate.sentence matches library verbatim", () => {
    const r = runFullDoctrineRelay(INPUT_ALL_FAMILIES);
    for (const hop of r.chain) {
      for (const attr of hop.result.findingFamilyAttributions ?? []) {
        const libEntry = FINDING_FAMILY_SENTENCES.find(
          s => s.family === attr.sentenceTemplate.family && s.tier === attr.sentenceTemplate.tier,
        );
        expect(libEntry).toBeDefined();
        expect(attr.sentenceTemplate.sentence).toBe(libEntry!.sentence);
        expect(attr.sentenceTemplate.sentenceHash).toBe(libEntry!.sentenceHash);
      }
    }
  });

  it('FVR banding is preserved via bandFVRRatio helper', () => {
    // Just a type-level confirmation — bandFVRRatio is exported and deterministic.
    expect(bandFVRRatio(1.0)).toBe(0);
    expect(bandFVRRatio(1.5)).toBe(1);
  });
});
