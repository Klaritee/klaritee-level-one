// Builds the local MCP adapter into .mcp-build and, unless --build-only is given, runs the MCP
// unit and stdio integration tests on the Node test runner. The stdio tests spawn the compiled
// server at .mcp-build/mcp/server.js with node directly, exactly as an MCP host does.
import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const buildDir = ".mcp-build";
const compiledTestsDir = join(buildDir, "mcp", "tests");
const buildOnly = process.argv.includes("--build-only");

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function findJavaScriptTests(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return findJavaScriptTests(path);
    return entry.isFile() && entry.name.endsWith(".test.js") ? [path] : [];
  });
}

rmSync(buildDir, { recursive: true, force: true });
run(process.execPath, ["./node_modules/typescript/bin/tsc", "-p", "tsconfig.mcp.json"]);
if (buildOnly) process.exit(0);

const testFiles = findJavaScriptTests(compiledTestsDir).sort();
if (testFiles.length === 0) {
  console.error(`No compiled MCP test files found in ${compiledTestsDir}`);
  process.exit(1);
}
run(process.execPath, ["--test", "--test-concurrency=1", ...testFiles]);
