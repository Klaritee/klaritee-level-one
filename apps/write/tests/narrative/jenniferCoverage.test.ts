/**
 * Jennifer draft — full coverage after registry expansion.
 * Before this session the engine fired exactly one attribution
 * (RTI_VALUE_BEFORE_ASK_DEFICIT). After registry expansion the engine must
 * surface at least eight attributions covering self-focus density /
 * dominant, category-specificity fraud, vague differentiation, decision-ease
 * collapse, outcome absence, and weak action momentum.
 */
import { runFullDoctrineRelay } from '../../src/verification/runtime/relay/runFullDoctrineRelay';
import type { FindingFamilyAttribution } from '../../src/verification/runtime/relay/contracts';

const JENNIFER_DRAFT = `Hi Jennifer,

I wanted to reach out and touch base because I've been following your company's growth and I think there's a lot of alignment with what we do at my firm. I've worked with dozens of companies in your space over the last five years, and my team has built a reputation for delivering real results. I run a boutique consulting practice that specializes in operational efficiency, and I believe we could bring real value to your organization.

Our approach is different from what you've probably seen before. We don't do cookie-cutter engagements. I personally lead every project, and I make sure our methodology fits the client. I've included a deck attached that walks through our framework and some of our recent wins. I'd love to get your thoughts.

Could you let me know when you're free for a quick call sometime in the next two weeks? I have some availability on Tuesdays and Thursdays. Looking forward to hearing from you at your earliest convenience.

Thanks in advance,
Marcus`;

describe('Jennifer draft — full coverage after registry expansion', () => {
  const response = runFullDoctrineRelay(JENNIFER_DRAFT);
  const attributions: FindingFamilyAttribution[] = response.chain.flatMap(
    (hop) => hop.result.findingFamilyAttributions ?? [],
  );

  function allWithCode(code: string): FindingFamilyAttribution[] {
    return attributions.filter((a) => a.reasonCode === code);
  }

  function findSentenceByExcerpt(excerpt: string): FindingFamilyAttribution[] {
    return attributions.filter((a) => a.span.excerpt.includes(excerpt));
  }

  it('preserves the original RTI_VALUE_BEFORE_ASK_DEFICIT attribution', () => {
    const existing = allWithCode('RTI_VALUE_BEFORE_ASK_DEFICIT');
    expect(existing.length).toBeGreaterThanOrEqual(1);
  });

  it('fires ILS_SELF_FOCUS_DOMINANT on the "dozens of companies" sentence', () => {
    const firings = findSentenceByExcerpt('dozens of companies');
    expect(firings.some((a) => a.reasonCode === 'ILS_SELF_FOCUS_DOMINANT')).toBe(true);
  });

  it('fires ILS_SELF_FOCUS_DOMINANT on the "personally lead" sentence', () => {
    const firings = findSentenceByExcerpt('personally lead every project');
    expect(firings.some((a) => a.reasonCode === 'ILS_SELF_FOCUS_DOMINANT')).toBe(true);
  });

  it('fires ILS_CATEGORY_SPECIFICITY_FRAUD on "real results"', () => {
    const firings = findSentenceByExcerpt('delivering real results');
    expect(firings.some((a) => a.reasonCode === 'ILS_CATEGORY_SPECIFICITY_FRAUD')).toBe(true);
  });

  it('fires ILS_CATEGORY_SPECIFICITY_FRAUD on "real value"', () => {
    const firings = findSentenceByExcerpt('bring real value');
    expect(firings.some((a) => a.reasonCode === 'ILS_CATEGORY_SPECIFICITY_FRAUD')).toBe(true);
  });

  it('fires ILS_VAGUE_DIFFERENTIATION_CLAIM on the "different from what" sentence', () => {
    const firings = findSentenceByExcerpt('different from what');
    expect(firings.some((a) => a.reasonCode === 'ILS_VAGUE_DIFFERENTIATION_CLAIM')).toBe(true);
  });

  it('fires OGC_OUTCOME_MISSING at least once', () => {
    const firings = allWithCode('OGC_OUTCOME_MISSING');
    expect(firings.length).toBeGreaterThanOrEqual(1);
  });

  it('fires OGC_DECISION_EASE_COLLAPSED at least once', () => {
    const firings = allWithCode('OGC_DECISION_EASE_COLLAPSED');
    expect(firings.length).toBeGreaterThanOrEqual(1);
  });

  it('fires OGC_ACTION_MOMENTUM_WEAK on "at your earliest convenience"', () => {
    const firings = findSentenceByExcerpt('earliest convenience');
    expect(firings.some((a) => a.reasonCode === 'OGC_ACTION_MOMENTUM_WEAK')).toBe(true);
  });

  it('emits at least 8 total attributions across the draft', () => {
    expect(attributions.length).toBeGreaterThanOrEqual(8);
  });

  it('every attribution carries a complete witness chain', () => {
    for (const a of attributions) {
      expect(a.span.sentenceId).toBeTruthy();
      expect(typeof a.span.charStart).toBe('number');
      expect(typeof a.span.charEnd).toBe('number');
      expect(a.span.excerpt.length).toBeGreaterThan(0);
      expect(a.span.attributionMethod).toBeTruthy();
      expect(a.sentenceTemplate.sentence.length).toBeGreaterThan(0);
      expect(a.sentenceTemplate.sentenceHash).toMatch(/^[0-9a-f]{64}$/);
      expect(a.sentenceTemplate.libraryVersion).toBe('1.1.0');
    }
  });

  it('registry version is 1.1.0', () => {
    expect(response.receipt.findingFamilyCoverage.registryVersion).toBe('1.1.0');
    expect(response.receipt.findingFamilyCoverage.libraryVersion).toBe('1.1.0');
  });

  it('is deterministic across two runs on the same input', () => {
    const again = runFullDoctrineRelay(JENNIFER_DRAFT);
    const a1 = response.chain.flatMap((h) => h.result.findingFamilyAttributions ?? []);
    const a2 = again.chain.flatMap((h) => h.result.findingFamilyAttributions ?? []);
    expect(JSON.stringify(a1)).toBe(JSON.stringify(a2));
  });
});
