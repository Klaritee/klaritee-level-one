/**
 * Builds parameterised SQL from a tagged template, the same way the Neon driver does: each
 * interpolated value becomes $1, $2, ... and is sent separately from the statement text, so no
 * value is ever spliced into the SQL.
 */
export function toParameterisedQuery(
  strings: TemplateStringsArray,
  values: readonly unknown[],
): { text: string; params: unknown[] } {
  const text = strings.reduce(
    (statement, part, index) => statement + part + (index < values.length ? `$${index + 1}` : ""),
    "",
  );
  return { text, params: [...values] };
}
