/**
 * Safe server-side fault logging.
 *
 * A fault is recorded as one JSON line holding a fixed event name, the error's class, a stable
 * machine code when the error carries one, and caller-supplied operational context. Nothing else
 * from the error is read.
 *
 * The error's message, stack, cause and any other properties are never logged. Errors raised while
 * handling a request can carry whatever the request carried: database driver errors include
 * statement parameters (key hashes, document fingerprints), and an engine error could quote the
 * contract it was reading. Recording only the class and code keeps every customer value, key and
 * request body out of the logs by construction rather than by inspection.
 *
 * Context is typed as primitives so a caller cannot pass an object through, and callers pass only
 * fixed operational values (a route, a stage, an authentication method), never request content.
 */

export type ServerFaultContext = Readonly<Record<string, string | number | boolean>>;

/** A class name, as code writes them. Anything else is reported as a plain Error. */
const ERROR_TYPE_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;

/**
 * A machine code such as a PostgreSQL SQLSTATE (23505) or a Node system code (ECONNREFUSED).
 * Upper case letters, digits and underscores only, so free text cannot pass as a code.
 */
const ERROR_CODE_PATTERN = /^[A-Z0-9_]{1,64}$/;

export function describeErrorType(error: unknown): string {
  if (error instanceof Error) {
    return ERROR_TYPE_PATTERN.test(error.name) ? error.name : "Error";
  }
  return error === null ? "null" : typeof error;
}

export function describeErrorCode(error: unknown): string | null {
  if (typeof error !== "object" || error === null || !("code" in error)) return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" && ERROR_CODE_PATTERN.test(code) ? code : null;
}

export function formatServerFault(
  event: string,
  error: unknown,
  context: ServerFaultContext = {},
): string {
  return JSON.stringify({
    ...context,
    level: "error",
    event,
    errorType: describeErrorType(error),
    errorCode: describeErrorCode(error),
  });
}

export function logServerFault(
  event: string,
  error: unknown,
  context: ServerFaultContext = {},
): void {
  console.error(formatServerFault(event, error, context));
}
