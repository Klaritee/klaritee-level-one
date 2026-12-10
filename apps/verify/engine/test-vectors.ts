// @ts-nocheck
import { evaluateExecutive } from "../app/api/evaluate/evaluateExecutive";
import * as fs from "fs";
import * as path from "path";

// Load all vector files
const execV0Path = path.join(__dirname, "../vectors/exec.v0.json");
const complianceV1Path = path.join(__dirname, "../vectors/compliance.v1.json");
const executiveV1Path = path.join(__dirname, "../vectors/executive.v1.json");

const execV0 = JSON.parse(fs.readFileSync(execV0Path, "utf8"));
const complianceV1 = JSON.parse(fs.readFileSync(complianceV1Path, "utf8"));
const executiveV1 = JSON.parse(fs.readFileSync(executiveV1Path, "utf8"));

// Combine all vectors
const allVectors = [
  ...execV0.vectors.map((v: any) => ({ ...v, source: "exec.v0" })),
  ...complianceV1.vectors.map((v: any) => ({ ...v, source: "compliance.v1" })),
  ...executiveV1.vectors.map((v: any) => ({ ...v, source: "executive.v1" })),
];

console.log(`Testing ${allVectors.length} golden vectors...\n`);

let passed = 0;
let failed = 0;

for (const vector of allVectors) {
  const result = evaluateExecutive(vector.input);
  const verdictMatch = result.verdict === vector.expected.verdict;

  if (verdictMatch) {
    console.log(`✅ ${vector.id} [${vector.source}]: ${vector.description}`);
    passed++;
  } else {
    console.log(`❌ ${vector.id} [${vector.source}]: Expected ${vector.expected.verdict}, got ${result.verdict}`);
    failed++;
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
console.log(`\nVector coverage:`);
console.log(`  exec.v0:       ${execV0.vectors.length} vectors`);
console.log(`  compliance.v1: ${complianceV1.vectors.length} vectors (B1-B6)`);
console.log(`  executive.v1:  ${executiveV1.vectors.length} vectors (C1-C3)`);
console.log(`  Total:         ${allVectors.length} vectors`);