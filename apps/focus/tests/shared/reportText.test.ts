import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { cssString, escapeHtml, formatCount, longDate } from "../../src/shared/report/text";
import { issuerInitials, issuerSlug, resolveIssuerName } from "../../src/shared/report/issuer";

test("report text helpers are pure and independent of locale", () => {
  assert.equal(formatCount(0), "0");
  assert.equal(formatCount(999), "999");
  assert.equal(formatCount(4748), "4,748");
  assert.equal(formatCount(1234567), "1,234,567");
  assert.equal(longDate("2026-12-02T00:00:00.000Z"), "December 2, 2026");
  assert.equal(longDate("not a date"), "not a date");
  assert.equal(escapeHtml(`<a href="x">Lane & 'Co'</a>`), "&lt;a href=&quot;x&quot;&gt;Lane &amp; &#39;Co&#39;&lt;/a&gt;");
  assert.equal(cssString("a</style>b"), '"a\\3C /style\\3E b"');
});

test("the issuer resolves, slugs and abbreviates the same way for every report", () => {
  assert.equal(resolveIssuerName(undefined), "Klaritee");
  assert.equal(resolveIssuerName("  "), "Klaritee");
  assert.equal(resolveIssuerName(" Ashcombe, Lane & Whitford LLP "), "Ashcombe, Lane & Whitford LLP");
  assert.equal(issuerSlug("Ashcombe, Lane & Whitford LLP"), "ashcombe-lane-whitford-llp");
  assert.equal(issuerInitials("Klaritee"), "KL");
  assert.equal(issuerInitials("Ashcombe, Lane & Whitford LLP"), "AL");
});

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith(".ts") ? [path] : [];
  });
}

test("no report reads the reader's locale or time zone", () => {
  const dirs = ["src/craneShoree/report", "src/shared/report"];
  for (const file of dirs.flatMap((dir) => sourceFiles(join(process.cwd(), dir)))) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /toLocale(String|DateString|TimeString)\(|Intl\./, `${file} must format without locale`);
  }
});
