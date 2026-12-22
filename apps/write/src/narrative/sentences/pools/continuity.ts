/**
 * Continuity sentence pools.
 * Engine-owned. Deterministically selected based on relay chain conditions.
 */

export const CONTINUITY_VERIFIED_POOL = [
  "Your message was evaluated twice and got the exact same answer both times. What you're seeing is real. This isn't an estimate and it isn't a guess, it's a deterministic result tied to this exact text. Same message, same result, every single time.",
  "Ran it twice. Matched perfectly. No drift, no guessing, same result every time. That's not how most analysis tools work, most of them give you a slightly different answer each run. This one doesn't. What you're looking at is the same thing you'd see if you ran it again right now.",
  "Deterministic confirmed. Identical result on both runs. This isn't a probability, it's a proof. Your exact message was processed through the full evaluation and produced the same output both times. That's what audit-grade means.",
  "Same input, same output, always. No off days. What you're looking at is the real read, not a snapshot, not an approximation, not a guess. It's reproducible. That's the design.",
  "Verified. Not vibes. Not approximation. The same answer, reproducible, every time you run this exact message. That's the thing nobody else in this category can say, and it's true because of the architecture, not because of marketing.",
  "Evaluated twice. Same result. That's not a coincidence, that's the architecture working exactly as designed. The fingerprint of your message, the result, all of it matches on both runs. You're looking at a real proof.",
];

export const CONTINUITY_HASH_LABEL =
  "This is the fingerprint of your exact message. It's how we prove this result belongs to this text and nothing else.";
