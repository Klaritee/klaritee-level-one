/**
 * Klaritee Focus MCP: allowed file roots.
 *
 * KLARITEE_FOCUS_MCP_ALLOWED_ROOTS holds a JSON array of absolute directory paths. JSON is used
 * so the value has one form on Windows, macOS and Linux: no platform path delimiter is involved.
 *
 *   macOS / Linux:  ["/Users/alex/Contracts", "/srv/contracts"]
 *   Windows:        ["C:\\Users\\Alex\\Contracts", "D:\\Legal"]
 *
 * The value is validated once, when the server starts. The whole configuration is either valid
 * or invalid: a single bad entry disables file analysis rather than being skipped. An unset or
 * empty value leaves file analysis disabled. Either way the other tools keep working.
 *
 * Nothing here returns, logs or echoes the value or any entry. An invalid configuration is
 * described only by a fixed reason code and the zero-based index of the failing entry.
 */

import { realpathSync, statSync } from "node:fs";
import * as nodePath from "node:path";

export const ALLOWED_ROOTS_ENV = "KLARITEE_FOCUS_MCP_ALLOWED_ROOTS";

export type AllowedRootsInvalidReason =
  | "NOT_JSON"
  | "NOT_ARRAY"
  | "EMPTY_ARRAY"
  | "ENTRY_NOT_STRING"
  | "ENTRY_EMPTY"
  | "ENTRY_FORM_REJECTED"
  | "ENTRY_NOT_ABSOLUTE"
  | "ENTRY_NOT_FOUND"
  | "ENTRY_NOT_DIRECTORY";

export const ALLOWED_ROOTS_INVALID_REASONS: Readonly<Record<AllowedRootsInvalidReason, string>> = {
  NOT_JSON: "The value is not valid JSON.",
  NOT_ARRAY: "The value is not a JSON array.",
  EMPTY_ARRAY: "The array is empty.",
  ENTRY_NOT_STRING: "An entry is not a string.",
  ENTRY_EMPTY: "An entry is an empty string.",
  ENTRY_FORM_REJECTED: "An entry is a URL, a device path, a glob pattern or contains a NUL character.",
  ENTRY_NOT_ABSOLUTE: "An entry is not an absolute path.",
  ENTRY_NOT_FOUND: "An entry does not exist.",
  ENTRY_NOT_DIRECTORY: "An entry is not a directory.",
};

export type AllowedRootsState =
  | { status: "CONFIGURED"; roots: readonly string[] }
  | { status: "NOT_CONFIGURED" }
  | { status: "INVALID"; reason: AllowedRootsInvalidReason; entryIndex?: number };

export type Platform = NodeJS.Platform;

export function pathModuleFor(platform: Platform): typeof nodePath.posix {
  return platform === "win32" ? nodePath.win32 : nodePath.posix;
}

const URL_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*:/;
const WINDOWS_DRIVE = /^[A-Za-z]:[\\/]/;
/** A Windows drive designator ("C:"), absolute or drive-relative. Never a URL scheme on Windows. */
const WINDOWS_DRIVE_DESIGNATOR = /^[A-Za-z]:/;
const WINDOWS_UNC = /^[\\/]{2}[^\\/?.][^\\/]*[\\/][^\\/]+/;
const DEVICE_OR_NAMESPACE = /^[\\/]{2}[?.][\\/]/;
const GLOB_CHARACTERS = /[*?[\]{}]/;

/**
 * True when the path is a URL, a Windows device or namespace path, a glob pattern, or contains a
 * NUL character. Such forms are refused before any file system call.
 */
export function isRejectedPathForm(path: string, platform: Platform): boolean {
  if (path.includes("\0")) return true;
  if (DEVICE_OR_NAMESPACE.test(path)) return true;
  if (GLOB_CHARACTERS.test(path)) return true;
  if (URL_SCHEME.test(path) && !(platform === "win32" && WINDOWS_DRIVE_DESIGNATOR.test(path))) return true;
  return false;
}

/** POSIX: starts with "/". Windows: a drive path (C:\...) or a UNC share (\\server\share\...). */
export function isAcceptedAbsolutePath(path: string, platform: Platform): boolean {
  if (platform === "win32") return WINDOWS_DRIVE.test(path) || WINDOWS_UNC.test(path);
  return path.startsWith("/");
}

/**
 * True when realPath lies strictly inside realRoot. Both must already be real paths. Windows
 * comparison is case-insensitive, as path.win32.relative is.
 */
export function isInsideRoot(realPath: string, realRoot: string, platform: Platform): boolean {
  const pathModule = pathModuleFor(platform);
  const relative = pathModule.relative(realRoot, realPath);
  if (relative === "" || pathModule.isAbsolute(relative)) return false;
  return relative !== ".." && !relative.startsWith(`..${pathModule.sep}`);
}

function invalid(reason: AllowedRootsInvalidReason, entryIndex?: number): AllowedRootsState {
  return entryIndex === undefined ? { status: "INVALID", reason } : { status: "INVALID", reason, entryIndex };
}

/**
 * Validate and resolve the configured roots. Each accepted root is returned as its real path, with
 * duplicates removed and the list sorted, so the same configuration always resolves the same way.
 */
export function resolveAllowedRoots(
  rawValue: string | undefined,
  platform: Platform = process.platform,
  realpath: (path: string) => string = realpathSync.native,
  isDirectory: (path: string) => boolean = (path) => statSync(path).isDirectory(),
): AllowedRootsState {
  if (rawValue === undefined || rawValue.trim() === "") return { status: "NOT_CONFIGURED" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawValue);
  } catch {
    return invalid("NOT_JSON");
  }
  if (!Array.isArray(parsed)) return invalid("NOT_ARRAY");
  if (parsed.length === 0) return invalid("EMPTY_ARRAY");

  const roots = new Set<string>();
  for (let index = 0; index < parsed.length; index += 1) {
    const entry: unknown = parsed[index];
    if (typeof entry !== "string") return invalid("ENTRY_NOT_STRING", index);
    if (entry.length === 0) return invalid("ENTRY_EMPTY", index);
    if (isRejectedPathForm(entry, platform)) return invalid("ENTRY_FORM_REJECTED", index);
    if (!isAcceptedAbsolutePath(entry, platform)) return invalid("ENTRY_NOT_ABSOLUTE", index);

    let real: string;
    try {
      real = realpath(entry);
    } catch {
      return invalid("ENTRY_NOT_FOUND", index);
    }
    let directory: boolean;
    try {
      directory = isDirectory(real);
    } catch {
      return invalid("ENTRY_NOT_FOUND", index);
    }
    if (!directory) return invalid("ENTRY_NOT_DIRECTORY", index);
    roots.add(real);
  }

  return { status: "CONFIGURED", roots: Object.freeze([...roots].sort()) };
}

/** The roots exactly as the process environment configures them. */
export function resolveAllowedRootsFromEnvironment(): AllowedRootsState {
  return resolveAllowedRoots(process.env[ALLOWED_ROOTS_ENV]);
}
