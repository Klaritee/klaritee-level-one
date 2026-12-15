import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cranePrintPageStyle } from "../../src/craneShoree/report/cranePrintPageStyle";

const source = (file: string) => readFileSync(join(process.cwd(), "src", "craneShoree", "report", file), "utf8");

test("full-page Letter print contract retains document background and page counters", () => {
  const css = cranePrintPageStyle({
    generatedAt: "2026-10-22T02:42:00Z",
    analysisId: "a8ca16708162e7d5",
    documentName: "Merger Agreement",
  });
  assert.match(css, /@page\{size:Letter;margin:0\.5in;background-color:#f4f0e6/);
  assert.match(css, /counter\(page\)/);
  assert.match(css, /counter\(pages\)/);
  assert.match(css, /a8ca16708162e7d5/);
  assert.match(css, /Merger Agreement/, "the running footer names the agreement");
  assert.match(css, /print-color-adjust:exact/);
});

test("an agreement name cannot close the print stylesheet", () => {
  const css = cranePrintPageStyle({
    generatedAt: "2026-10-22T02:42:00Z",
    analysisId: "a8ca16708162e7d5",
    documentName: "</style><script>alert(1)</script>",
  });
  assert.equal(css.match(/<\/style>/g)?.length, 1, "only the stylesheet's own closing tag may appear");
  assert.equal(css.includes("<script>"), false);
  assert.match(css, /\\3C \/style\\3E /);
});

test("all multi-page report generators use the shared print-page contract", () => {
  for (const name of ["craneCompanionArtifacts.ts", "craneRawDiagnostic.ts"]) {
    const css = source(name);
    assert.match(css, /cranePrintPageStyle\(data\.metadata\)/);
    assert.doesNotMatch(css, /@page\{size:Letter;margin:0\.5in/);
    assert.doesNotMatch(css, /@media print\{body\{padding:0;background:#fff/);
  }
});

test("the reference one-page report templates retain their approved full-bleed pages", () => {
  for (const name of ["craneExecutiveSummaryTemplate.ts", "craneCategoryCoverageTemplate.ts"]) {
    assert.match(source(name), /@page\{size:Letter;margin:0\}/);
  }
});
