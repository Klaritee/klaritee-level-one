import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";

import { EXTRACTION_MESSAGES, MAX_DOCUMENT_BYTES } from "../../lib/documentExtraction/extractDocumentText";
import {
  ALLOWED_ROOTS_INVALID_REASONS,
  isInsideRoot,
  isRejectedPathForm,
  resolveAllowedRoots,
  type AllowedRootsState,
} from "../security/allowedRoots";
import { readContractFile, type ContractFileRead } from "../security/readContractFile";
import { TOOL_ERROR_MESSAGES } from "../toolErrors";

/**
 * The file boundary under attack. Real files, directories, symlinks and a FIFO are created in a
 * fresh temporary directory and removed afterward.
 */

const POSIX = process.platform !== "win32";
const SENTINEL = "CONFIDENTIAL-SENTINEL-d81e";

let workspace: string;
let root: string;
let outside: string;
let configured: AllowedRootsState;
const faults: string[] = [];
const reportFault = (event: string) => faults.push(event);

before(() => {
  workspace = realpathSync(mkdtempSync(join(tmpdir(), "focus-mcp-security-")));
  root = join(workspace, "root");
  outside = join(workspace, "outside");
  mkdirSync(join(root, "sub"), { recursive: true });
  mkdirSync(join(root, "folder.txt"));
  mkdirSync(outside);
  mkdirSync(join(workspace, "root-evil"));
  writeFileSync(join(root, "contract.txt"), "This Agreement shall be governed by the laws of Delaware.");
  writeFileSync(join(root, "program.exe"), "x");
  writeFileSync(join(root, "noextension"), "x");
  writeFileSync(join(root, "legacy.doc"), "x");
  writeFileSync(join(root, "exact.txt"), Buffer.alloc(MAX_DOCUMENT_BYTES, 0x61));
  writeFileSync(join(root, "oversized.txt"), Buffer.alloc(MAX_DOCUMENT_BYTES + 1, 0x61));
  writeFileSync(join(outside, "secret.txt"), SENTINEL);
  writeFileSync(join(workspace, "root-evil", "a.txt"), SENTINEL);
  if (POSIX) {
    symlinkSync(join(outside, "secret.txt"), join(root, "escape.txt"));
    symlinkSync(outside, join(root, "escape-dir"));
    symlinkSync(join(root, "contract.txt"), join(root, "alias.md"));
    symlinkSync(join(root, "program.exe"), join(root, "disguised.txt"));
  }
  configured = resolveAllowedRoots(JSON.stringify([root]));
});

after(() => {
  rmSync(workspace, { recursive: true, force: true });
});

function expectRefusal(result: ContractFileRead, code: string): void {
  if (result.ok) assert.fail(`expected ${code}, got success`);
  assert.equal(result.error.code, code);
  assert.equal(JSON.stringify(result).includes(workspace), false, "a refusal must not echo the path");
  assert.equal(JSON.stringify(result).includes(SENTINEL), false, "a refusal must not echo content");
}

describe("KLARITEE_FOCUS_MCP_ALLOWED_ROOTS parsing", () => {
  it("treats an unset or blank value as not configured", () => {
    for (const value of [undefined, "", "   "]) {
      assert.deepEqual(resolveAllowedRoots(value), { status: "NOT_CONFIGURED" });
    }
  });

  it("rejects values that are not a non-empty JSON array of strings", () => {
    assert.deepEqual(resolveAllowedRoots(`not json ${SENTINEL}`), { status: "INVALID", reason: "NOT_JSON" });
    assert.deepEqual(resolveAllowedRoots(`{"root":"${SENTINEL}"}`), { status: "INVALID", reason: "NOT_ARRAY" });
    assert.deepEqual(resolveAllowedRoots(`"${SENTINEL}"`), { status: "INVALID", reason: "NOT_ARRAY" });
    assert.deepEqual(resolveAllowedRoots("[]"), { status: "INVALID", reason: "EMPTY_ARRAY" });
    assert.deepEqual(resolveAllowedRoots("[1]"), { status: "INVALID", reason: "ENTRY_NOT_STRING", entryIndex: 0 });
    assert.deepEqual(resolveAllowedRoots('[""]'), { status: "INVALID", reason: "ENTRY_EMPTY", entryIndex: 0 });
  });

  it("rejects relative, URL, glob and NUL entries and names only the failing index", () => {
    const cases: [string, string][] = [
      ["relative/contracts", "ENTRY_NOT_ABSOLUTE"],
      ["./contracts", "ENTRY_NOT_ABSOLUTE"],
      ["~/contracts", "ENTRY_NOT_ABSOLUTE"],
      [`file://${root}`, "ENTRY_FORM_REJECTED"],
      [`${root}/*`, "ENTRY_FORM_REJECTED"],
      [`${root}\u0000x`, "ENTRY_FORM_REJECTED"],
    ];
    for (const [entry, reason] of cases) {
      const state = resolveAllowedRoots(JSON.stringify([root, entry]), "linux");
      assert.deepEqual(state, { status: "INVALID", reason, entryIndex: 1 }, entry);
      assert.equal(JSON.stringify(state).includes(entry), false);
    }
  });

  it("rejects a missing directory and a file", () => {
    assert.deepEqual(resolveAllowedRoots(JSON.stringify([join(workspace, "missing")])), {
      status: "INVALID",
      reason: "ENTRY_NOT_FOUND",
      entryIndex: 0,
    });
    assert.deepEqual(resolveAllowedRoots(JSON.stringify([join(root, "contract.txt")])), {
      status: "INVALID",
      reason: "ENTRY_NOT_DIRECTORY",
      entryIndex: 0,
    });
  });

  it("resolves valid roots to sorted, de-duplicated real paths", () => {
    const state = resolveAllowedRoots(JSON.stringify([root, outside, `${root}/sub/..`]));
    assert.deepEqual(state, { status: "CONFIGURED", roots: [outside, root].sort() });
  });

  it("has a fixed description for every invalid reason", () => {
    for (const text of Object.values(ALLOWED_ROOTS_INVALID_REASONS)) assert.ok(text.length > 0);
  });

  it("applies Windows path rules", () => {
    const directories = (path: string) => path;
    const isDirectory = () => true;
    const win = (entries: string[]) => resolveAllowedRoots(JSON.stringify(entries), "win32", directories, isDirectory);
    assert.equal(win(["C:\\Contracts", "d:/Legal", "\\\\fileserver\\legal\\contracts"]).status, "CONFIGURED");
    assert.deepEqual(win(["\\Contracts"]), { status: "INVALID", reason: "ENTRY_NOT_ABSOLUTE", entryIndex: 0 });
    assert.deepEqual(win(["C:Contracts"]), { status: "INVALID", reason: "ENTRY_NOT_ABSOLUTE", entryIndex: 0 });
    assert.deepEqual(win(["\\\\?\\C:\\Contracts"]), { status: "INVALID", reason: "ENTRY_FORM_REJECTED", entryIndex: 0 });
    assert.deepEqual(win(["\\\\.\\PhysicalDrive0"]), { status: "INVALID", reason: "ENTRY_FORM_REJECTED", entryIndex: 0 });
    assert.deepEqual(win(["https://example.com/contracts"]), { status: "INVALID", reason: "ENTRY_FORM_REJECTED", entryIndex: 0 });
  });
});

describe("path helpers", () => {
  it("decides containment on path segments, not string prefixes", () => {
    assert.equal(isInsideRoot("/data/root/a.txt", "/data/root", "linux"), true);
    assert.equal(isInsideRoot("/data/root/sub/a.txt", "/data/root", "linux"), true);
    assert.equal(isInsideRoot("/data/root-evil/a.txt", "/data/root", "linux"), false);
    assert.equal(isInsideRoot("/data/root", "/data/root", "linux"), false);
    assert.equal(isInsideRoot("/data/other/a.txt", "/data/root", "linux"), false);
    assert.equal(isInsideRoot("/data/..root/a.txt", "/data", "linux"), true);
  });

  it("compares Windows paths without regard to case", () => {
    assert.equal(isInsideRoot("c:\\contracts\\a.pdf", "C:\\Contracts", "win32"), true);
    assert.equal(isInsideRoot("D:\\Contracts\\a.pdf", "C:\\Contracts", "win32"), false);
  });

  it("refuses URL, device, glob and NUL forms", () => {
    for (const path of ["file:///etc/passwd", "http://x/y.txt", "/a/*.txt", "/a/?.txt", "/a/[ab].txt", "/a/{a,b}.txt", "/a\u0000b"]) {
      assert.equal(isRejectedPathForm(path, "linux"), true, path);
    }
    assert.equal(isRejectedPathForm("C:\\a.txt", "win32"), false);
    assert.equal(isRejectedPathForm("C:\\a.txt", "linux"), true);
    assert.equal(isRejectedPathForm("//?/C:/a.txt", "win32"), true);
    assert.equal(isRejectedPathForm("/home/alex/contract.txt", "linux"), false);
  });
});

describe("readContractFile", () => {
  it("refuses every path when roots are not configured or invalid", async () => {
    const target = join(root, "contract.txt");
    expectRefusal(await readContractFile(target, { status: "NOT_CONFIGURED" }, reportFault), "ALLOWED_ROOTS_NOT_CONFIGURED");
    expectRefusal(
      await readContractFile(target, { status: "INVALID", reason: "NOT_JSON" }, reportFault),
      "ALLOWED_ROOTS_INVALID",
    );
  });

  it("reads a supported file inside a root, byte for byte", async () => {
    const result = await readContractFile(join(root, "contract.txt"), configured, reportFault);
    if (!result.ok) assert.fail(result.error.code);
    assert.equal(result.extension, "txt");
    assert.equal(Buffer.from(result.bytes).toString("utf8"), "This Agreement shall be governed by the laws of Delaware.");
  });

  it("refuses relative paths and rejected forms", async () => {
    expectRefusal(await readContractFile("contract.txt", configured, reportFault), "PATH_NOT_ABSOLUTE");
    expectRefusal(await readContractFile("root/contract.txt", configured, reportFault), "PATH_NOT_ABSOLUTE");
    expectRefusal(await readContractFile(`file://${root}/contract.txt`, configured, reportFault), "PATH_FORM_REJECTED");
    expectRefusal(await readContractFile(`${root}/*.txt`, configured, reportFault), "PATH_FORM_REJECTED");
    expectRefusal(await readContractFile(`${root}/contract.txt\u0000.pdf`, configured, reportFault), "PATH_FORM_REJECTED");
  });

  it("refuses a missing file", async () => {
    expectRefusal(await readContractFile(join(root, "missing.txt"), configured, reportFault), "FILE_NOT_FOUND");
    expectRefusal(await readContractFile(join(root, "contract.txt", "child.txt"), configured, reportFault), "FILE_NOT_FOUND");
  });

  it("refuses traversal out of the root", async () => {
    expectRefusal(
      await readContractFile(join(root, "sub", "..", "..", "outside", "secret.txt"), configured, reportFault),
      "PATH_OUTSIDE_ALLOWED_ROOTS",
    );
    expectRefusal(await readContractFile(`${root}/../outside/secret.txt`, configured, reportFault), "PATH_OUTSIDE_ALLOWED_ROOTS");
  });

  it("refuses a sibling directory that shares the root's name as a prefix", async () => {
    expectRefusal(
      await readContractFile(join(workspace, "root-evil", "a.txt"), configured, reportFault),
      "PATH_OUTSIDE_ALLOWED_ROOTS",
    );
  });

  it("refuses symlink escape through a file link and a directory link", { skip: !POSIX && "symlinks require POSIX permissions" }, async () => {
    expectRefusal(await readContractFile(join(root, "escape.txt"), configured, reportFault), "PATH_OUTSIDE_ALLOWED_ROOTS");
    expectRefusal(
      await readContractFile(join(root, "escape-dir", "secret.txt"), configured, reportFault),
      "PATH_OUTSIDE_ALLOWED_ROOTS",
    );
  });

  it("follows a symlink that stays inside the root and takes the extension from the real file", { skip: !POSIX && "symlinks require POSIX permissions" }, async () => {
    const inside = await readContractFile(join(root, "alias.md"), configured, reportFault);
    if (!inside.ok) assert.fail(inside.error.code);
    assert.equal(inside.extension, "txt");
    expectRefusal(await readContractFile(join(root, "disguised.txt"), configured, reportFault), "UNSUPPORTED_FILE_TYPE");
  });

  it("refuses directories, including one named like a file", async () => {
    expectRefusal(await readContractFile(root + "/sub", configured, reportFault), "NOT_A_REGULAR_FILE");
    expectRefusal(await readContractFile(join(root, "folder.txt"), configured, reportFault), "NOT_A_REGULAR_FILE");
  });

  it("refuses a FIFO without blocking", { skip: !POSIX && "FIFOs are POSIX only" }, async () => {
    const fifo = join(root, "pipe.txt");
    const made = spawnSync("mkfifo", [fifo]);
    assert.equal(made.status, 0, "mkfifo must succeed");
    expectRefusal(await readContractFile(fifo, configured, reportFault), "NOT_A_REGULAR_FILE");
  });

  it("refuses a device", { skip: !POSIX && "/dev is POSIX only" }, async () => {
    const deviceRoot = resolveAllowedRoots(JSON.stringify(["/dev"]));
    assert.equal(deviceRoot.status, "CONFIGURED");
    expectRefusal(await readContractFile("/dev/null", deviceRoot, reportFault), "NOT_A_REGULAR_FILE");
    expectRefusal(await readContractFile("/dev/zero", deviceRoot, reportFault), "NOT_A_REGULAR_FILE");
  });

  it("refuses unsupported extensions and legacy .doc", async () => {
    expectRefusal(await readContractFile(join(root, "program.exe"), configured, reportFault), "UNSUPPORTED_FILE_TYPE");
    expectRefusal(await readContractFile(join(root, "noextension"), configured, reportFault), "UNSUPPORTED_FILE_TYPE");
    const legacy = await readContractFile(join(root, "legacy.doc"), configured, reportFault);
    expectRefusal(legacy, "LEGACY_DOC_UNSUPPORTED");
    assert.equal(!legacy.ok && legacy.error.message, EXTRACTION_MESSAGES.legacyDoc);
  });

  it("accepts exactly 10 MB and refuses one byte more", async () => {
    const exact = await readContractFile(join(root, "exact.txt"), configured, reportFault);
    if (!exact.ok) assert.fail(exact.error.code);
    assert.equal(exact.bytes.byteLength, MAX_DOCUMENT_BYTES);
    const over = await readContractFile(join(root, "oversized.txt"), configured, reportFault);
    expectRefusal(over, "FILE_TOO_LARGE");
    assert.equal(!over.ok && over.error.message, EXTRACTION_MESSAGES.fileTooLarge);
  });

  it("uses only fixed messages and reports no fault for expected refusals", () => {
    assert.ok(Object.values(TOOL_ERROR_MESSAGES).every((message) => !message.includes(workspace)));
    assert.deepEqual(faults, []);
  });
});
