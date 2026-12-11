// engine/__tests__/fixtures/documents/testDocuments.ts
// Shared fixture loader for all contract/regression test suites.
// Loads .txt fixtures from the fixtures directory and exposes them
// as named constants and an ALL_DOCS array for test.each usage.

import * as fs from "fs";
import * as path from "path";

const FIXTURES_DIR = path.join(__dirname, "..");

function load(name: string): string {
  return fs.readFileSync(path.join(FIXTURES_DIR, name), "utf-8");
}

// ─── Named constants for targeted tests ───────────────────────────
export const DOC_MULTI_HIT = load("multi-detector-collision.txt");
export const DOC_STRUCTURAL = load("buried-hedge.txt");
export const DOC_CLEAN = load("clean-short.txt");
export const DOC_CONTRADICTION = load("multi-contradiction.txt");
export const DOC_TABLE = load("table-bullets.txt");
export const DOC_FINANCIAL = load("financial-suppression.txt");
export const DOC_QUALIFIER = load("qualifier-suppression.txt");
export const DOC_LOW_CONFIDENCE = load("low-confidence-edge.txt");

// ─── ALL_DOCS array for test.each ─────────────────────────────────
// Each entry has { name, text } so test.each can use $name in titles.
export const ALL_DOCS = [
  { name: "multi-detector-collision", text: DOC_MULTI_HIT },
  { name: "buried-hedge", text: DOC_STRUCTURAL },
  { name: "clean-short", text: DOC_CLEAN },
  { name: "multi-contradiction", text: DOC_CONTRADICTION },
  { name: "table-bullets", text: DOC_TABLE },
  { name: "financial-suppression", text: DOC_FINANCIAL },
  { name: "qualifier-suppression", text: DOC_QUALIFIER },
  { name: "low-confidence-edge", text: DOC_LOW_CONFIDENCE },
];
