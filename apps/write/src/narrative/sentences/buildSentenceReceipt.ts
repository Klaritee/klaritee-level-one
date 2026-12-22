/**
 * Builds a receipt-governed verification block for sentence outputs.
 * This ties every visible sentence to a governed hash chain so an auditor
 * can independently reproduce exactly what the user saw.
 *
 * Receipt governance means:
 *   - same input + same engine state = same sentenceReceiptHash
 *   - different sentence output = different sentenceReceiptHash
 *   - auditor can reproduce exact sentences from: chain + sourceInputHash + this receipt
 */
import { createHash } from 'crypto';
import type { PresentationLayer, SentenceField } from './buildPresentationLayer';
import type { RelayHop } from '../../verification/runtime/relay/contracts';
import {
  FINDING_FAMILY_SENTENCES,
  FINDING_FAMILY_LIBRARY_VERSION,
} from './findingFamilyLibrary';

export const SENTENCE_LIBRARY_VERSION = '1.0.0';

const DOCTRINE_CANONICAL_ORDER: readonly string[] = [
  'ILS', 'RTI', 'CTS', 'ESG', 'OGC', 'RPI', 'NTI', 'FVR', 'MTE', 'MFDX', 'RATH', 'MCI',
];

export type SentenceVerificationEntry = {
  section: string;
  poolKey: string;
  index: number;
  seed: string;
  sentenceHash: string;
  libraryVersion: string;
};

export type SentenceReceipt = {
  libraryVersion: string;
  sentenceReceiptHash: string;
  sections: SentenceVerificationEntry[];
};

function hashString(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function buildEntry(section: string, field: SentenceField): SentenceVerificationEntry {
  return {
    section,
    poolKey: field.poolKey,
    index: field.index,
    seed: field.seed,
    sentenceHash: hashString(field.sentence),
    libraryVersion: SENTENCE_LIBRARY_VERSION,
  };
}

export function buildSentenceReceipt(
  presentation: PresentationLayer,
  chain: RelayHop[] = [],
  sourceInputHash: string = '',
): SentenceReceipt {
  const sections: SentenceVerificationEntry[] = [
    buildEntry('heroVerdict', presentation.heroVerdict),
    buildEntry('spotOn', presentation.spotOn),
    buildEntry('effortCheck', presentation.effortCheck),
    buildEntry('worthAdjusting', presentation.worthAdjusting),
    buildEntry('atAGlance', presentation.atAGlance.opener),
    buildEntry('zoom', presentation.zoom.opener),
  ];

  // Append findingFamilyAttributions in canonical order:
  //   doctrine canonical order → span.charStart ascending → reasonCode lex.
  const orderedHops = chain
    .slice()
    .sort((a, b) =>
      DOCTRINE_CANONICAL_ORDER.indexOf(a.doctrineId) -
      DOCTRINE_CANONICAL_ORDER.indexOf(b.doctrineId),
    );

  for (const hop of orderedHops) {
    const attrs = hop.result.findingFamilyAttributions;
    if (!attrs || attrs.length === 0) continue;
    const sorted = attrs.slice().sort((a, b) => {
      if (a.span.charStart !== b.span.charStart) return a.span.charStart - b.span.charStart;
      if (a.reasonCode < b.reasonCode) return -1;
      if (a.reasonCode > b.reasonCode) return 1;
      return 0;
    });
    for (const attr of sorted) {
      const libraryIndex = FINDING_FAMILY_SENTENCES.findIndex(
        s => s.family === attr.sentenceTemplate.family && s.tier === attr.sentenceTemplate.tier,
      );
      sections.push({
        section: 'findingFamilyAttributions',
        poolKey: `${attr.sentenceTemplate.family}__${attr.sentenceTemplate.tier}`,
        index: libraryIndex,
        seed: sourceInputHash,
        sentenceHash: attr.sentenceTemplate.sentenceHash,
        libraryVersion: FINDING_FAMILY_LIBRARY_VERSION,
      });
    }
  }

  const canonical = JSON.stringify(sections);
  const sentenceReceiptHash = hashString(canonical);

  return {
    libraryVersion: SENTENCE_LIBRARY_VERSION,
    sentenceReceiptHash,
    sections,
  };
}
