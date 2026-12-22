/**
 * Reads a dotted path such as "replayVerification.passed" from an engine
 * record. Returns undefined when any step is absent, so the page can say the
 * field is not present instead of inventing a value.
 */
export function readPath(record: unknown, dottedPath: string): unknown {
  let current: unknown = record;
  for (const key of dottedPath.split('.')) {
    if (typeof current !== 'object' || current === null || !(key in current)) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}
