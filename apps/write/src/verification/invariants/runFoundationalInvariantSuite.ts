import type { CanonicalizableValue } from '../core/serializationTypes';
import type { ReceiptEnvelope, ReplayEnvelope } from '../core/receiptTypes';
import type { InvariantReport } from '../core/invariantTypes';
import { assertNoNullLikeValuesInCanonicalPayload } from './assertNoNullLikeValuesInCanonicalPayload';
import { assertReceiptDigestCompleteness } from './assertReceiptDigestCompleteness';
import { assertReplayEnvelopeCompleteness } from './assertReplayEnvelopeCompleteness';
import { assertCanonicalReasonCodes } from './assertCanonicalReasonCodes';

export type FoundationalInvariantInput = {
  canonicalPayload: CanonicalizableValue;
  receiptEnvelope: ReceiptEnvelope;
  replayEnvelope: ReplayEnvelope;
  reasonCodes: string[];
};

export const runFoundationalInvariantSuite = (input: FoundationalInvariantInput): InvariantReport => {
  const failures: InvariantReport['failures'] = [];

  const checks: Array<{ name: string; run: () => void }> = [
    { name: 'assertNoNullLikeValuesInCanonicalPayload', run: () => assertNoNullLikeValuesInCanonicalPayload(input.canonicalPayload) },
    { name: 'assertCanonicalReasonCodes', run: () => assertCanonicalReasonCodes(input.reasonCodes) },
    { name: 'assertReceiptDigestCompleteness', run: () => assertReceiptDigestCompleteness(input.receiptEnvelope) },
    { name: 'assertReplayEnvelopeCompleteness', run: () => assertReplayEnvelopeCompleteness(input.replayEnvelope) },
  ];

  checks.forEach((check) => {
    try {
      check.run();
    } catch (error) {
      failures.push({
        invariant: check.name,
        reason: error instanceof Error ? error.message : String(error),
      });
    }
  });

  return {
    pass: failures.length === 0,
    failures,
  };
};
