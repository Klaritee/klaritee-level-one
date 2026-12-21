#!/usr/bin/env node
/**
 * Klaritee Focus MCP: stdio entry point.
 *
 * Launch with node directly, never through npm (npm writes its own output to stdout):
 *
 *   node <path to apps/focus>/.mcp-build/mcp/server.js
 *
 * stdout carries MCP protocol messages and nothing else. Before any analysis code is loaded, every
 * console method is replaced with a no-op, so no library (pdf.js prints warnings with
 * console.log) can write to the protocol channel or put document-derived text into a log.
 *
 * stderr receives only fixed-format operational lines written by this file: an event name, a
 * fixed reason or error class, and fixed context. Never contract text, extracted text, paths,
 * filenames, environment values, secrets or tool arguments.
 */

import { formatServerFault } from "../lib/serverLog";

// ── Protocol channel guard ───────────────────────────────────────────────────

const CONSOLE_METHODS = ["log", "info", "debug", "warn", "error", "trace", "dir", "dirxml", "table"] as const;
const silent = () => undefined;
for (const method of CONSOLE_METHODS) {
  (console as unknown as Record<string, unknown>)[method] = silent;
}

function writeOperationalLine(line: string): void {
  try {
    process.stderr.write(`${line}\n`);
  } catch {
    // stderr unavailable: nothing else may be written anywhere.
  }
}

function writeFault(event: string, error: unknown): void {
  writeOperationalLine(formatServerFault(event, error, { component: "focus-mcp" }));
}

// ── Startup ──────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  // Loaded after the guard so nothing they do at load time can reach stdout. require() keeps
  // every module, the SDK included, on its CommonJS build: mixing the SDK's ESM and CommonJS
  // builds would create two incompatible McpServer classes in one process.
  /* eslint-disable @typescript-eslint/no-require-imports */
  const { serveStdio } = require("@modelcontextprotocol/server/stdio") as typeof import("@modelcontextprotocol/server/stdio");
  const { createFocusMcpServer } = require("./createFocusMcpServer") as typeof import("./createFocusMcpServer");
  const { resolveAllowedRootsFromEnvironment } = require("./security/allowedRoots") as typeof import("./security/allowedRoots");
  /* eslint-enable @typescript-eslint/no-require-imports */

  const allowedRoots = resolveAllowedRootsFromEnvironment();
  if (allowedRoots.status === "INVALID") {
    const detail: Record<string, string | number> = {
      component: "focus-mcp",
      level: "error",
      event: "focus.mcp.allowed_roots_invalid",
      reason: allowedRoots.reason,
    };
    if (allowedRoots.entryIndex !== undefined) detail.entryIndex = allowedRoots.entryIndex;
    writeOperationalLine(JSON.stringify(detail));
  }

  const handle = serveStdio(() => createFocusMcpServer({ allowedRoots, reportFault: writeFault }), {
    onerror: (error) => writeFault("focus.mcp.transport_error", error),
  });

  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    handle
      .close()
      .catch((error: unknown) => writeFault("focus.mcp.shutdown_error", error))
      .finally(() => process.exit(0));
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}

process.on("uncaughtException", (error) => {
  writeFault("focus.mcp.uncaught_exception", error);
  process.exit(1);
});
process.on("unhandledRejection", (error) => {
  writeFault("focus.mcp.unhandled_rejection", error);
  process.exit(1);
});

main().catch((error: unknown) => {
  writeFault("focus.mcp.startup_failed", error);
  process.exit(1);
});
