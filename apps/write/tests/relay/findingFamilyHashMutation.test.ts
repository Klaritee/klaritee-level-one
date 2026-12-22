/**
 * Mutation-proof tests — asserts that canonicalChainHash covers every
 * findingFamilyAttributions field, and that sentenceReceiptHash covers
 * every attribution sentence section.
 */
import { runFullDoctrineRelay } from '../../src/verification/runtime/relay/runFullDoctrineRelay';
import { buildSentenceReceipt } from '../../src/narrative/sentences/buildSentenceReceipt';
import { buildPresentationLayer } from '../../src/narrative/sentences/buildPresentationLayer';
import { createHash } from 'crypto';
import type { FindingFamilyAttribution } from '../../src/verification/runtime/relay/contracts';

const FAMILY_FIRING_INPUT =
  'I wanted to reach out and see if you could review the attached. Let me know when you get a chance.';

describe('finding-family hash mutation proofs', () => {
  it('two runs of the same input produce identical canonicalChainHash', () => {
    const a = runFullDoctrineRelay(FAMILY_FIRING_INPUT);
    const b = runFullDoctrineRelay(FAMILY_FIRING_INPUT);
    expect(a.receipt.canonicalChainHash).toBe(b.receipt.canonicalChainHash);
    expect(a.receipt.sourceInputHash).toBe(b.receipt.sourceInputHash);
    expect(a.receipt.canonicalBatonLineageHash).toBe(b.receipt.canonicalBatonLineageHash);
  });

  it('mutating a findingFamilyAttributions field changes canonicalChainHash', () => {
    const r = runFullDoctrineRelay(FAMILY_FIRING_INPUT);
    const originalCanonicalJson = JSON.stringify(r.chain.map(h => h.result));
    const originalHash = createHash('sha256').update(originalCanonicalJson).digest('hex');
    expect(originalHash).toBe(r.receipt.canonicalChainHash);

    // Mutate the first attribution severity tier
    let mutated = false;
    for (const hop of r.chain) {
      const attrs = hop.result.findingFamilyAttributions;
      if (attrs && attrs.length > 0) {
        const clone: FindingFamilyAttribution = JSON.parse(JSON.stringify(attrs[0]));
        clone.severityTier = clone.severityTier === 'SOFT' ? 'HARD' : 'SOFT';
        hop.result.findingFamilyAttributions = [clone, ...attrs.slice(1)];
        mutated = true;
        break;
      }
    }
    expect(mutated).toBe(true);

    const mutatedJson = JSON.stringify(r.chain.map(h => h.result));
    const mutatedHash = createHash('sha256').update(mutatedJson).digest('hex');
    expect(mutatedHash).not.toBe(originalHash);
  });

  it('sentenceReceiptHash changes when the library sentenceHash of an attribution is mutated', () => {
    const r = runFullDoctrineRelay(FAMILY_FIRING_INPUT);
    const sentences = buildPresentationLayer(r.chain, r.receipt.sourceInputHash);

    const receiptA = buildSentenceReceipt(sentences, r.chain, r.receipt.sourceInputHash);

    // Mutate an attribution's sentenceTemplate.sentenceHash and rebuild
    let mutated = false;
    const hopsWithAttrs = r.chain.map(h => ({
      ...h,
      result: {
        ...h.result,
        findingFamilyAttributions: h.result.findingFamilyAttributions?.map(a => ({ ...a })) ?? undefined,
      },
    }));
    for (const hop of hopsWithAttrs) {
      if (hop.result.findingFamilyAttributions && hop.result.findingFamilyAttributions.length > 0) {
        hop.result.findingFamilyAttributions[0].sentenceTemplate = {
          ...hop.result.findingFamilyAttributions[0].sentenceTemplate,
          sentenceHash: '0'.repeat(64),
        };
        mutated = true;
        break;
      }
    }
    expect(mutated).toBe(true);
    const receiptB = buildSentenceReceipt(sentences, hopsWithAttrs as typeof r.chain, r.receipt.sourceInputHash);

    expect(receiptA.sentenceReceiptHash).not.toBe(receiptB.sentenceReceiptHash);
  });

  it('receipt includes segmentation and findingFamilyCoverage blocks', () => {
    const r = runFullDoctrineRelay(FAMILY_FIRING_INPUT);
    expect(r.receipt.segmentation.tokenizerVersion).toBe('1.0.0');
    expect(r.receipt.segmentation.canonicalTextHash.length).toBe(64);
    expect(r.receipt.segmentation.sentenceCount).toBeGreaterThan(0);
    expect(r.receipt.findingFamilyCoverage.libraryVersion).toBe('1.1.0');
    expect(r.receipt.findingFamilyCoverage.registryVersion).toBe('1.1.0');
    expect(r.receipt.findingFamilyCoverage.genericPhraseListVersion).toBe('1.0.0');
    expect(r.receipt.findingFamilyCoverage.attributedReasonCodeCount).toBeGreaterThanOrEqual(0);
  });

  it('no attribution data leaks into any baton', () => {
    const r = runFullDoctrineRelay(FAMILY_FIRING_INPUT);
    for (const b of r.batonLineage) {
      const json = JSON.stringify(b);
      expect(json.includes('findingFamilyAttribution')).toBe(false);
      expect(json.includes('severityTier')).toBe(false);
      expect(json.includes('sentenceTemplate')).toBe(false);
    }
    for (const hop of r.chain) {
      const json = JSON.stringify(hop.baton);
      expect(json.includes('findingFamilyAttribution')).toBe(false);
    }
  });
});
