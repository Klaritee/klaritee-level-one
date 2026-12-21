/**
 * Klaritee Focus MCP: the one way the file tool reads a file.
 *
 * Order of checks (each refusal is a fixed code and message, never the path):
 *   1. Allowed roots must be configured and valid (fail closed).
 *   2. The path must be a plain absolute local path: no URL, device or namespace path, glob
 *      pattern or NUL character.
 *   3. realpath resolves every symlink and ".." segment. A missing file is FILE_NOT_FOUND.
 *   4. The real path must lie inside a real allowed root, so traversal and symlink escape fail.
 *   5. stat must report a regular file. Directories, devices, FIFOs and sockets are refused here,
 *      before any open, because opening a FIFO for reading can block.
 *   6. The real path's extension must be pdf, docx, txt or md (legacy .doc has its own message).
 *   7. The file is opened read-only, non-blocking and without following a final symlink. fstat on
 *      the open handle must show the same regular file (device and inode) as step 5, at most
 *      10 MB. Reading stops one byte past the limit, so a file that grows is still refused.
 *
 * Exactly one file is read. Nothing is listed, globbed, scanned or written.
 */

import { constants, type Stats } from "node:fs";
import { open, realpath, stat } from "node:fs/promises";

import {
  EXTRACTION_MESSAGES,
  documentExtension,
  isSupportedDocumentExtension,
  type SupportedDocumentExtension,
} from "../../lib/documentExtraction/extractDocumentText";
import { MAX_FILE_BYTES } from "../schemas";
import { toolError, type FocusToolError } from "../toolErrors";
import {
  isAcceptedAbsolutePath,
  isInsideRoot,
  isRejectedPathForm,
  pathModuleFor,
  type AllowedRootsState,
  type Platform,
} from "./allowedRoots";

export type ContractFileRead =
  | { ok: true; extension: SupportedDocumentExtension; bytes: Uint8Array }
  | { ok: false; error: FocusToolError };

function refuse(error: FocusToolError): ContractFileRead {
  return { ok: false, error };
}

function errorCode(error: unknown): string | undefined {
  return typeof error === "object" && error !== null && "code" in error && typeof error.code === "string"
    ? error.code
    : undefined;
}

const NOT_FOUND_CODES = new Set(["ENOENT", "ENOTDIR"]);

// O_NOFOLLOW and O_NONBLOCK are POSIX flags. Node defines them as undefined on Windows, where 0
// leaves them out.
const OPEN_FLAGS = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0);

function sameFile(a: Stats, b: Stats): boolean {
  return a.dev === b.dev && a.ino === b.ino;
}

export async function readContractFile(
  requestedPath: string,
  allowedRoots: AllowedRootsState,
  reportFault: (event: string, error: unknown) => void,
  platform: Platform = process.platform,
): Promise<ContractFileRead> {
  if (allowedRoots.status === "NOT_CONFIGURED") return refuse(toolError("ALLOWED_ROOTS_NOT_CONFIGURED"));
  if (allowedRoots.status === "INVALID") return refuse(toolError("ALLOWED_ROOTS_INVALID"));

  if (isRejectedPathForm(requestedPath, platform)) return refuse(toolError("PATH_FORM_REJECTED"));
  if (!isAcceptedAbsolutePath(requestedPath, platform)) return refuse(toolError("PATH_NOT_ABSOLUTE"));

  let realPath: string;
  try {
    realPath = await realpath(requestedPath);
  } catch (error) {
    if (NOT_FOUND_CODES.has(errorCode(error) ?? "")) return refuse(toolError("FILE_NOT_FOUND"));
    reportFault("focus.mcp.file_resolve_failed", error);
    return refuse(toolError("FILE_UNREADABLE"));
  }

  if (!allowedRoots.roots.some((root) => isInsideRoot(realPath, root, platform))) {
    return refuse(toolError("PATH_OUTSIDE_ALLOWED_ROOTS"));
  }

  let pathStats: Stats;
  try {
    pathStats = await stat(realPath);
  } catch (error) {
    if (NOT_FOUND_CODES.has(errorCode(error) ?? "")) return refuse(toolError("FILE_NOT_FOUND"));
    reportFault("focus.mcp.file_stat_failed", error);
    return refuse(toolError("FILE_UNREADABLE"));
  }
  if (!pathStats.isFile()) return refuse(toolError("NOT_A_REGULAR_FILE"));

  const extension = documentExtension(pathModuleFor(platform).basename(realPath));
  if (extension === "doc") {
    return refuse({ code: "LEGACY_DOC_UNSUPPORTED", message: EXTRACTION_MESSAGES.legacyDoc });
  }
  if (!isSupportedDocumentExtension(extension)) return refuse(toolError("UNSUPPORTED_FILE_TYPE"));
  if (pathStats.size > MAX_FILE_BYTES) {
    return refuse({ code: "FILE_TOO_LARGE", message: EXTRACTION_MESSAGES.fileTooLarge });
  }

  let handle;
  try {
    handle = await open(realPath, OPEN_FLAGS);
  } catch (error) {
    if (NOT_FOUND_CODES.has(errorCode(error) ?? "")) return refuse(toolError("FILE_NOT_FOUND"));
    reportFault("focus.mcp.file_open_failed", error);
    return refuse(toolError("FILE_UNREADABLE"));
  }

  try {
    const handleStats = await handle.stat();
    if (!handleStats.isFile() || !sameFile(handleStats, pathStats)) {
      return refuse(toolError("NOT_A_REGULAR_FILE"));
    }
    if (handleStats.size > MAX_FILE_BYTES) {
      return refuse({ code: "FILE_TOO_LARGE", message: EXTRACTION_MESSAGES.fileTooLarge });
    }

    const buffer = Buffer.alloc(MAX_FILE_BYTES + 1);
    let total = 0;
    while (total < buffer.length) {
      const { bytesRead } = await handle.read(buffer, total, buffer.length - total, total);
      if (bytesRead === 0) break;
      total += bytesRead;
    }
    if (total > MAX_FILE_BYTES) {
      return refuse({ code: "FILE_TOO_LARGE", message: EXTRACTION_MESSAGES.fileTooLarge });
    }
    return { ok: true, extension, bytes: new Uint8Array(buffer.buffer, buffer.byteOffset, total) };
  } catch (error) {
    reportFault("focus.mcp.file_read_failed", error);
    return refuse(toolError("FILE_UNREADABLE"));
  } finally {
    await handle.close().catch((error: unknown) => reportFault("focus.mcp.file_close_failed", error));
  }
}
