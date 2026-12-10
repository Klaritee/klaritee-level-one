import type { RepairSuggestion, Occurrence } from "@/engine/config/types";

/**
 * Single source of truth for repair contract validation.
 * Called from useRepairMode (generation gate) and buildEnrichedSpans (dev assertion).
 */
export function validateRepairSuggestion(
  repair: RepairSuggestion,
  occurrence: Occurrence,
  reasonCode: string
): void {
  if (repair.occurrenceId !== occurrence.id) {
    throw new Error(
      `Repair occurrenceId mismatch: expected ${occurrence.id}, got ${repair.occurrenceId}`
    );
  }
  if (repair.originalText !== occurrence.text) {
    throw new Error(
      `Repair originalText mismatch on ${occurrence.id}: ` +
      `expected "${occurrence.text}", got "${repair.originalText}"`
    );
  }
  if (repair.reasonCode !== reasonCode) {
    throw new Error(
      `Repair reasonCode mismatch on ${occurrence.id}: ` +
      `expected "${reasonCode}", got "${repair.reasonCode}"`
    );
  }
  if (!repair.replacement || repair.replacement.trim().length === 0) {
    throw new Error(`Repair replacement is empty on ${occurrence.id}`);
  }
  if (repair.replacement.trim() === occurrence.text.trim()) {
    console.warn(`[repair] No-op repair detected on ${occurrence.id} — replacement identical to original`);
  }
  if (repair.replacement.length > occurrence.text.length * 5) {
    throw new Error(`Repair replacement suspiciously large on ${occurrence.id}`);
  }
}

/**
 * Validates that an exported snippet exactly matches the canonical occurrence.text.
 * Enforces the "screen = export" invariant for all export paths.
 * Silent no-op in production.
 *
 * @param snippet - The text being written to the export
 * @param occurrence - The source occurrence object
 * @param context - Where this validation is happening (for error messages)
 * @throws Error in development if mismatch or missing data
 */
export function validateExportSnippet(
  snippet: string | undefined | null,
  occurrence: { id: string; text: string } | null | undefined,
  context: string = "unknown export path"
): void {
  if (process.env.NODE_ENV === 'production') return;
  if (!occurrence) {
    throw new Error(
      `[Export Validation] Missing occurrence object in ${context}. ` +
      `Cannot validate snippet without source occurrence.`
    );
  }
  if (!occurrence.id) {
    throw new Error(
      `[Export Validation] Occurrence missing id in ${context}. ` +
      `All occurrences must have stable IDs for traceability.`
    );
  }
  if (typeof occurrence.text !== 'string' || occurrence.text.trim() === '') {
    throw new Error(
      `[Export Validation] Occurrence ${occurrence.id} has missing or empty .text in ${context}. ` +
      `Cannot export invalid/missing flagged text.`
    );
  }
  const norm = (s: string) => s.trim().replace(/\s+/g, ' ');
  const normalizedSnippet = norm(snippet ?? '');
  const normalizedOccurrence = norm(occurrence.text);
  if (normalizedSnippet !== normalizedOccurrence) {
    throw new Error(
      `[Export Validation] Snippet mismatch for occurrence ${occurrence.id} in ${context}\n` +
      `  Expected (from occurrence.text): "${normalizedOccurrence}"\n` +
      `  Got (export payload):          "${normalizedSnippet}"\n` +
      `  Difference length: ${Math.abs(normalizedSnippet.length - normalizedOccurrence.length)} chars\n` +
      `  Fix: Ensure export uses occurrence.text directly without re-derivation or truncation.`
    );
  }
  if (normalizedSnippet.length < 5) {
    console.warn(
      `[Export Validation Warning] Very short snippet for ${occurrence.id} in ${context}: ` +
      `"${normalizedSnippet}" — verify this is intentional.`
    );
  }
  if (normalizedSnippet.length > 1000) {
    console.warn(
      `[Export Validation Warning] Very long snippet for ${occurrence.id} in ${context} ` +
      `(${normalizedSnippet.length} chars) — confirm this is expected for this occurrence.`
    );
  }
}

export function validateExportPayloadSnippets(
  findings: Array<{ occurrences?: Array<{ text?: string }> }>,
  context: string
): void {
  if (process.env.NODE_ENV === 'production') return;
  findings
    .flatMap(f => f.occurrences ?? [])
    .forEach((o, i) => {
      if (!o.text || o.text.trim() === '') {
        console.warn(`[Export Validation] Empty flagged text at position ${i} in ${context}`);
      }
    });
}
