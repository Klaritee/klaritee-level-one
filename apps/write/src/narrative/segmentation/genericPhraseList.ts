/**
 * Frozen, curated list of generic-phrase markers used to anchor
 * GENERIC_PHRASING findings when no direct evidence is available.
 *
 * Hits are counted by case-insensitive substring membership. One phrase
 * counts once per sentence even if it appears multiple times.
 *
 * The list is frozen for v1. Any addition requires a version bump and
 * a receipt schema note. GENERIC_PHRASE_LIST_VERSION flows through the
 * receipt via findingFamilyCoverage.
 */

export const GENERIC_PHRASE_LIST_VERSION = '1.0.0';

export const GENERIC_PHRASES: readonly string[] = Object.freeze([
  'circling back',
  'touching base',
  'just checking in',
  'wanted to reach out',
  'hope this finds you well',
  "hope you're doing well",
  'as per our conversation',
  'per our last',
  'per our previous',
  'following up',
  'quick question',
  'just a quick',
  'when you get a chance',
  'at your earliest convenience',
  'let me know',
  'looking forward to hearing',
  'thanks in advance',
  'any thoughts',
  'any updates',
  'friendly reminder',
  'gentle reminder',
  'just a reminder',
  'sorry to bother',
  'sorry for the delay',
  'happy to chat',
  'happy to discuss',
  'looping you in',
  'keeping you in the loop',
  'on my radar',
  'top of mind',
  'synergy',
  'deep dive',
  'low-hanging fruit',
  'move the needle',
  'take this offline',
]);

export function countGenericPhraseHits(sentenceText: string): number {
  const lower = sentenceText.toLowerCase();
  let hits = 0;
  for (const phrase of GENERIC_PHRASES) {
    if (lower.includes(phrase)) hits++;
  }
  return hits;
}
