import { readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const testBuildDir = ".test-build";
const compiledTestsDir = join(testBuildDir, "tests");

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: false });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

function findJavaScriptTests(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return findJavaScriptTests(path);
    return entry.isFile() && entry.name.endsWith(".js") ? [path] : [];
  });
}

rmSync(testBuildDir, { recursive: true, force: true });
run(process.execPath, ["./node_modules/typescript/bin/tsc", "-p", "tsconfig.test.json"]);
const testFiles = findJavaScriptTests(compiledTestsDir).sort();
if (testFiles.length === 0) {
  console.error(`No compiled test files found in ${compiledTestsDir}`);
  process.exit(1);
}
run(process.execPath, ["--test", ...testFiles]);
