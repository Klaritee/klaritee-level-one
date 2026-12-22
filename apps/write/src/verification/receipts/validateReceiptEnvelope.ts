import type { ReceiptEnvelope } from '../core/receiptTypes';

const requiredCanonicalPayloadKeys: Array<keyof ReceiptEnvelope['canonicalPayloads']> = [
  'input',
  'normalizedInput',
  'witness',
  'reasoning',
  'output',
  'doctrine',
];

const requiredReceiptDigestFields: Array<keyof ReceiptEnvelope['receipt']> = [
  'inputDigestPrimary',
  'inputDigestSecondary',
  'normalizedInputDigestPrimary',
  'normalizedInputDigestSecondary',
  'witnessDigestPrimary',
  'witnessDigestSecondary',
  'reasoningDigestPrimary',
  'reasoningDigestSecondary',
  'outputDigestPrimary',
  'outputDigestSecondary',
  'doctrineDigestPrimary',
  'doctrineDigestSecondary',
];

const requiredDigestDomains: Array<keyof ReceiptEnvelope['digests']> = [
  'input',
  'normalizedInput',
  'witness',
  'reasoning',
  'output',
  'doctrine',
];

export const validateReceiptEnvelope = (envelope: ReceiptEnvelope): void => {
  for (const field of requiredReceiptDigestFields) {
    if (!envelope.receipt[field] || typeof envelope.receipt[field] !== 'string') {
      throw new Error(`Receipt envelope invalid: missing receipt digest field ${field}`);
    }
  }

  for (const key of requiredCanonicalPayloadKeys) {
    const value = envelope.canonicalPayloads[key];
    if (!value || typeof value !== 'string') {
      throw new Error(`Receipt envelope invalid: canonical payload missing for ${key}`);
    }
  }

  for (const domain of requiredDigestDomains) {
    const digestSet = envelope.digests[domain];
    if (!digestSet?.primary || !digestSet?.secondary) {
      throw new Error(`Receipt envelope invalid: missing dual digests for domain ${domain}`);
    }
  }

  if (envelope.receipt.primaryAlgorithm !== 'SHA-256' || envelope.receipt.secondaryAlgorithm !== 'SHA3-512') {
    throw new Error('Receipt envelope invalid: unsupported digest algorithms');
  }
};
