import type { ReplayEnvelope } from '../core/receiptTypes';

const requiredDigestDomains: Array<keyof ReplayEnvelope['digestRefs']> = [
  'input',
  'normalizedInput',
  'witness',
  'reasoning',
  'output',
  'doctrine',
];

export const assertReplayEnvelopeCompleteness = (replayEnvelope: ReplayEnvelope): void => {
  if (!replayEnvelope.canonicalInputPayload || !replayEnvelope.normalizedInputPayload) {
    throw new Error('Replay envelope incomplete: canonical or normalized payload missing');
  }

  if (!replayEnvelope.engineVersion || !replayEnvelope.doctrineVersion || !replayEnvelope.schemaVersion) {
    throw new Error('Replay envelope incomplete: version metadata missing');
  }

  for (const domain of requiredDigestDomains) {
    const digestRefs = replayEnvelope.digestRefs[domain];
    if (!digestRefs?.primary || !digestRefs?.secondary) {
      throw new Error(`Replay envelope incomplete: digest references missing for ${domain}`);
    }
  }
};
