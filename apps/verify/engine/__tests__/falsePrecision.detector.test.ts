import { detectFalsePrecision } from '@/engine/detectors/falsePrecision';
import type { CalibrationDocumentContext, CalibrationDiscourseRole } from '@/engine/config/types';

function run(sentences: string[], roles?: CalibrationDiscourseRole[]) {
  const context: CalibrationDocumentContext = {
    sentences,
    fullText: sentences.join(' '),
    documentType: 'general_other',
    discourseRoles: roles || sentences.map(() => 'FACT_CLAIM'),
    metadata: {},
  };
  return detectFalsePrecision(sentences, context);
}

describe('detectFalsePrecision', () => {
  it('does not flag routine reporting patterns', () => {
    const flags = run([
      'We project we can reduce total cost of ownership by 32-38% over a five-year horizon.',
      'Revenue grew 28% year-over-year as reported by IDG.',
      'In FY24, 812 (95.9%) were rated as fully compliant.',
      'The team achieved a 100% completion rate with an average filing time of 3.2 business days against the regulatory requirement.',
    ]);

    expect(flags).toHaveLength(0);
  });

  it('emits one flag per risky sentence instead of a single document-level flag', () => {
    const flags = run([
      'Our analysis shows an addressable market of $847 billion by 2029.',
      'The platform delivers 99.997% uptime and processes 10 billion events daily.',
    ]);

    expect(flags).toHaveLength(2);
    expect(flags.map((f) => f.sentenceIndex)).toEqual([0, 1]);
  });

  it('flags financial precision claims at high severity for large ROI', () => {
    const flags = run(['The proposal projects ROI exceeding 340% over a three-year horizon.']);

    expect(flags).toHaveLength(1);
    expect(flags[0].rawSeverity).toBe('HIGH');
  });

  it('keeps product capability precision claims at MED severity', () => {
    const flags = run(
      ['The service guarantees 99.997% uptime and handles 10 billion events daily.'],
      ['PRODUCT_CAPABILITY']
    );

    expect(flags).toHaveLength(1);
    expect(flags[0].rawSeverity).toBe('MED');
    expect(flags[0].discourseRole).toBe('PRODUCT_CAPABILITY');
  });

  it('uses local citation context and does not suppress unrelated risky sentences', () => {
    const flags = run([
      'According to Gartner (2024), incident rates fell 12% year-over-year.',
      'The initiative will deliver $4.7 million per year in unrealized productivity gains.',
    ]);

    expect(flags).toHaveLength(1);
    expect(flags[0].sentenceIndex).toBe(1);
    expect(flags[0].rawSeverity).toBe('HIGH');
  });
});
