/**
 * API key names.
 *
 * Shared by the Settings panel, which uses it to decide whether Generate is enabled, and by the
 * server, which is the authority and applies it again before anything is stored. Pure and free of
 * Node APIs so the browser bundle can import it.
 *
 * A name is a label a person types to recognize a key later. Leading and trailing spaces and
 * repeated inner spaces are accidents of typing, so they are normalized away. Control characters
 * are refused rather than stripped, because silently changing what a person typed would show them
 * a label they did not enter.
 *
 * Length is counted in Unicode code points, which is what PostgreSQL's char_length counts, so the
 * limit here and the CHECK in migrations/008_focus_api_keys.sql agree on every input.
 */

export const API_KEY_NAME_MAX_LENGTH = 64;

export type ApiKeyNameResult =
  | { ok: true; name: string }
  | { ok: false; reason: "empty" | "too_long" | "invalid_characters" };

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f-\u009f]/;

export function normalizeApiKeyName(input: string): string {
  return input.trim().replace(/\s+/g, " ");
}

export function validateApiKeyName(input: unknown): ApiKeyNameResult {
  if (typeof input !== "string") return { ok: false, reason: "empty" };

  // Whitespace of any kind (tab, newline from a paste) is a space. Every other control character
  // is refused.
  const name = normalizeApiKeyName(input);
  if (CONTROL_CHARACTERS.test(name)) return { ok: false, reason: "invalid_characters" };

  if (name.length === 0) return { ok: false, reason: "empty" };
  if (Array.from(name).length > API_KEY_NAME_MAX_LENGTH) return { ok: false, reason: "too_long" };

  return { ok: true, name };
}

export function describeApiKeyNameProblem(
  reason: Extract<ApiKeyNameResult, { ok: false }>["reason"],
): string {
  switch (reason) {
    case "empty":
      return "Enter a name for the key.";
    case "too_long":
      return `Use ${API_KEY_NAME_MAX_LENGTH} characters or fewer.`;
    case "invalid_characters":
      return "Use letters, numbers, spaces and punctuation only.";
  }
}
