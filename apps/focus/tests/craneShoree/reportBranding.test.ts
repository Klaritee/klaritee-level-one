import assert from "node:assert/strict";
import test from "node:test";
import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import {
  buildCraneArtifactFilename,
  generateCraneAnnotatedRedline,
  generateCraneArtifactDocument,
  type CraneHtmlArtifactKind,
} from "../../src/craneShoree/report/craneReportDownload";

const SOURCE = "The Klaritee agreement requires the provider to indemnify the customer under the governing law clause.";
const GENERATED = "2026-10-28T00:00:00.000Z";
const FIRM = "Ashcombe, Lane & Whitford LLP";
const KINDS: CraneHtmlArtifactKind[] = [
  "executive-summary", "category-coverage", "report-of-findings",
  "flagged-clauses", "proof-and-evidence", "certificate", "diagnostic-report",
];

test("every HTML report is issued by Klaritee by default and under any firm's name on request", () => {
  const result = runCraneShoreeTermAnalysis(SOURCE);
  const snapshot = JSON.stringify(result);
  for (const kind of KINDS) {
    const plain = generateCraneArtifactDocument(kind, result, { generatedAt: GENERATED });
    const blank = generateCraneArtifactDocument(kind, result, { generatedAt: GENERATED, issuerName: "   " });
    const firm = generateCraneArtifactDocument(kind, result, { generatedAt: GENERATED, issuerName: FIRM });
    assert.deepEqual(plain, blank, `${kind}: a blank issuer must mean Klaritee`);
    assert.match(plain.filename, /^klaritee-/);
    assert.match(firm.filename, /^ashcombe-lane-whitford-llp-/);
    assert.ok(firm.html.includes("Ashcombe, Lane &amp; Whitford LLP"), `${kind}: the firm must appear, escaped`);
    assert.ok(firm.html.includes(result.deterministicOutputHash) || firm.html.includes(result.deterministicOutputHash.slice(0, 12)), `${kind}: the seal must be unchanged`);
  }
  assert.equal(JSON.stringify(result), snapshot, "The issuer must never mutate the analysis result");
});

test("an issuer name cannot inject markup into any HTML report", () => {
  const result = runCraneShoreeTermAnalysis(SOURCE);
  const hostile = `<script>alert("x")</script> & "Partners"`;
  for (const kind of KINDS) {
    const doc = generateCraneArtifactDocument(kind, result, { generatedAt: GENERATED, issuerName: hostile });
    assert.equal(doc.html.includes("<script>alert"), false, `${kind}: issuer must be escaped`);
    assert.ok(doc.html.includes("&lt;script&gt;"), `${kind}: issuer must still appear, escaped`);
  }
});

test("the redline carries the issuer, escaped, and never changes the marked contract text", () => {
  const result = runCraneShoreeTermAnalysis(SOURCE);
  const plain = generateCraneAnnotatedRedline(result, { generatedAt: GENERATED });
  const firm = generateCraneAnnotatedRedline(result, { generatedAt: GENERATED, issuerName: FIRM });
  const plainPackage = new TextDecoder().decode(plain.bytes);
  const firmPackage = new TextDecoder().decode(firm.bytes);
  assert.match(plain.filename, /^klaritee-/);
  assert.match(firm.filename, /^ashcombe-lane-whitford-llp-/);
  assert.equal(plain.markedCount, firm.markedCount);
  assert.deepEqual(plain.skipped, firm.skipped);
  assert.match(plainPackage, /<dc:creator>Klaritee<\/dc:creator>/);
  assert.match(plainPackage, /w:initials="KL"/);
  assert.match(firmPackage, /<dc:creator>Ashcombe, Lane &amp; Whitford LLP<\/dc:creator>/);
  assert.match(firmPackage, /w:author="Ashcombe, Lane &amp; Whitford LLP"/);
  assert.match(firmPackage, /w:initials="AL"/);
  assert.match(firmPackage, /The Klaritee agreement requires/);
  assert.ok(firmPackage.includes(result.deterministicOutputHash));
});

test("default report filenames stay unchanged for existing callers", () => {
  assert.equal(
    buildCraneArtifactFilename("executive-summary", "abc123", GENERATED),
    "klaritee-executive-summary_abc123_2026-10-28.pdf",
  );
});
