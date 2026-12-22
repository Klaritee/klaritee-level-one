/**
 * Framework-neutral write-analyze backend handler.
 * Single source of truth for the write-analyze response pipeline.
 * Both Next.js and Express routes are thin wrappers around this function.
 */
import { createHash } from 'crypto';
import { runFullDoctrineRelay } from '../verification/runtime/relay/runFullDoctrineRelay';
import { ENGINE_VERSION, CONTRACT_VERSION } from '../config/version';
import { buildPresentationLayer } from '../narrative/sentences/buildPresentationLayer';
import { buildSentenceReceipt } from '../narrative/sentences/buildSentenceReceipt';
import {
  classifyWriteAnalyzeClaimability,
  buildClaimabilityReceipt,
} from './classifyWriteAnalyzeClaimability';
import type { RelayResult } from '../verification/runtime/relay/contracts';
import type { PresentationLayer } from '../narrative/sentences/buildPresentationLayer';
import type { SentenceReceipt } from '../narrative/sentences/buildSentenceReceipt';
import type { ClaimabilityDecision, ClaimabilityReceipt } from './classifyWriteAnalyzeClaimability';

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------
export type WriteAnalyzeResult = {
  success: true;
  claimability: 'CLAIMABLE';
  engineVersion: string;
  contractVersion: string;
  data: RelayResult;
  sentences: PresentationLayer;
  sentenceReceipt: SentenceReceipt;
  spanAttribution: {
    state: string;
    label: string;
  };
};

export type WriteAnalyzeNonClaimable = {
  success: true;
  claimability: 'NON_CLAIMABLE';
  engineVersion: string;
  contractVersion: string;
  claimabilityDecision: ClaimabilityDecision;
  claimabilityReceipt: ClaimabilityReceipt;
  spanAttribution: {
    state: 'NON_CLAIMABLE';
    label: string;
  };
};

export type WriteAnalyzeError = {
  success: false;
  error: string;
};

export type WriteAnalyzeResponse = WriteAnalyzeResult | WriteAnalyzeNonClaimable | WriteAnalyzeError;

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------
export function handleWriteAnalyze(text: string): WriteAnalyzeResponse {
  if (!text || !text.trim()) {
    return { success: false, error: 'Missing required field: text' };
  }

  const trimmed = text.trim();

  // Claimability gate — runs BEFORE the relay
  const claimabilityDecision = classifyWriteAnalyzeClaimability(trimmed);

  if (claimabilityDecision.state === 'NON_CLAIMABLE') {
    const sourceInputHash = createHash('sha256').update(trimmed).digest('hex');
    const claimabilityReceipt = buildClaimabilityReceipt(sourceInputHash, claimabilityDecision);

    return {
      success: true,
      claimability: 'NON_CLAIMABLE',
      engineVersion: ENGINE_VERSION,
      contractVersion: CONTRACT_VERSION,
      claimabilityDecision,
      claimabilityReceipt,
      spanAttribution: {
        state: 'NON_CLAIMABLE',
        label: 'Input does not contain enough structural material to support analysis. Write more of your message and try again.',
      },
    };
  }

  // CLAIMABLE path — full relay + sentence layer
  let relayResult: RelayResult;
  try {
    relayResult = runFullDoctrineRelay(trimmed);
  } catch (error) {
    return {
      success: false,
      error: `Relay execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }

  try {
    const wordCount = trimmed.split(/\s+/).filter(t => t.length > 0).length;
    const sentences = buildPresentationLayer(relayResult.chain, relayResult.receipt.sourceInputHash, wordCount);
    const sentenceReceipt = buildSentenceReceipt(sentences, relayResult.chain, relayResult.receipt.sourceInputHash);

    const totalAttributions = relayResult.chain.reduce(
      (sum, hop) => sum + (hop.result.findingFamilyAttributions?.length ?? 0),
      0,
    );
    const spanAttribution = totalAttributions > 0
      ? {
          state: 'SENTENCE_CLAIMABLE',
          label: 'Sentence-level span attribution available for five finding families: SELF_FOCUS, ASK_WITHOUT_VALUE, GENERIC_PHRASING, MISSING_NEXT_STEP, HARD_TO_SAY_YES.',
        }
      : {
          state: 'NON_CLAIMABLE',
          label: 'Span-level attribution not yet available. Hover and sentence-level detail will activate when the engine extension is complete.',
        };

    return {
      success: true,
      claimability: 'CLAIMABLE',
      engineVersion: ENGINE_VERSION,
      contractVersion: CONTRACT_VERSION,
      data: relayResult,
      sentences,
      sentenceReceipt,
      spanAttribution,
    };
  } catch (error) {
    return {
      success: false,
      error: `Response assembly failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}
