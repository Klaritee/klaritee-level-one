import type { ReceiptEnvelope } from '../core/receiptTypes';

export const assertReceiptDigestCompleteness = (envelope: ReceiptEnvelope): void => {
  const required = [
    envelope.receipt.inputDigestPrimary,
    envelope.receipt.inputDigestSecondary,
    envelope.receipt.normalizedInputDigestPrimary,
    envelope.receipt.normalizedInputDigestSecondary,
    envelope.receipt.witnessDigestPrimary,
    envelope.receipt.witnessDigestSecondary,
    envelope.receipt.reasoningDigestPrimary,
    envelope.receipt.reasoningDigestSecondary,
    envelope.receipt.outputDigestPrimary,
    envelope.receipt.outputDigestSecondary,
    envelope.receipt.doctrineDigestPrimary,
    envelope.receipt.doctrineDigestSecondary,
  ];

  if (required.some((entry) => !entry)) {
    throw new Error('Receipt digest completeness invariant failed');
  }
};
