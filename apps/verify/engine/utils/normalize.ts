// engine/utils/normalize.ts
// Deterministic normalization so hashes + matching are stable.

export function normalizeInput(raw: string): string {
  const s = (raw ?? "").toString();

  // Normalize newlines, collapse whitespace, trim
  const normalized = s
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return normalized;
}

export function lower(s: string): string {
  return (s ?? "").toLowerCase();
}
