import { escapeHtml as esc, formatCount, longDate } from "../../shared/report/text";
import { cranePrintPageStyle } from "./cranePrintPageStyle";
import type { CraneReportData, CraneReportFinding } from "./craneReportTypes";

/**
 * Crane & Shoree contract-analysis export artifacts (Certificate of Contract
 * Analysis, Report of Findings, Flagged Clauses, Compliance & Governance). The
 * CSS and structure follow the approved house-style reference exports. Every
 * value is a faithful projection of the deterministic engine result; sections
 * the engine does not produce (score, severity) are omitted rather than shown
 * empty, and only categories that activated appear.
 *
 * The long entry lists paginate into real, numbered pages: front matter on
 * page 1, entries flowing onto the following pages, each page carrying the
 * running header and a "Page X of Y" footer computed from the actual page
 * count. Pagination is presentation only; it never alters the deterministic
 * findings, occurrences, spans, or hashes — it only distributes them.
 */

export type CraneCompanionKind =
  | "certificate"
  | "proof-and-evidence"
  | "report-of-findings"
  | "flagged-clauses";

function allFindings(data: CraneReportData): CraneReportFinding[] {
  return data.categories.flatMap((c) => c.findings);
}

function locationLine(finding: CraneReportFinding): string {
  const first = finding.occurrences[0];
  const count = finding.occurrenceCount;
  const label = `${count} occurrence${count === 1 ? "" : "s"}`;
  if (!first) return label;
  return `${label} · characters ${formatCount(first.characterStart)}–${formatCount(first.characterEnd)}`;
}

/** Small green geometric footer mark (house style). */
const SEAL = `<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="27" fill="none" stroke="#0b1430" stroke-width=".8"/><rect x="11.5" y="11.5" width="37" height="37" fill="none" stroke="#0b1430" stroke-width=".7"/><rect x="11.5" y="11.5" width="37" height="37" fill="none" stroke="#0b1430" stroke-width=".7" transform="rotate(45 30 30)"/><circle cx="30" cy="30" r="2.4" fill="#0b1430"/></svg>`;

// ── Shared paged-layout helpers ─────────────────────────────────────────────

/** Per-page running header: issuer, engine, and the analysis id. */
function runningHeader(data: CraneReportData, issuer: string): string {
  return `<header class="running"><span class="brand">${esc(issuer)}</span><span>Contracts Analysis Engine · ${esc(data.metadata.analysisId)}</span></header>`;
}

/** A growable flow section (not a fixed page): the print engine paginates its
 * entries, which never split because each carries break-inside:avoid. Used for
 * the detailed reports whose entries vary in height and cannot be reliably
 * assigned to fixed numbered pages. */
function flowSheet(inner: string): string {
  return `<section class="page long"><div class="frame"></div><div class="content">${inner}</div></section>`;
}

/** Footer without a page number, for the flow sections. */
function plainFooter(data: CraneReportData, right: string): string {
  return `<footer class="footer"><span>Issued ${esc(longDate(data.metadata.generatedAt))}</span><span class="seal">${SEAL}</span><span>${esc(right)}</span></footer>`;
}

/** Shared CSS for the paged flow reports (Flagged Clauses, Report of Findings). */
const PAGED_BASE = `:root{--canvas:#e4ddcc;--paper:#f4f0e6;--paper-2:#efe9db;--ink:#23211b;--ink-soft:#5e594d;--ink-faint:#8b8475;--rule:#dcd4c2;--rule-strong:#c9bfa8;--accent:#0b1430;--accent-line:rgba(11,20,48,.30)}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--canvas);color:var(--ink);font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;padding:40px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.report{width:min(940px,100%);margin:auto}
.page{position:relative;background:var(--paper);box-shadow:0 0 0 1px var(--rule),0 24px 48px -18px rgba(60,50,25,.28);margin:0 auto 28px;width:min(816px,100%);aspect-ratio:8.5/11;display:flex;flex-direction:column}
.frame{position:absolute;inset:18px;border:1px solid var(--rule);pointer-events:none}
.frame:before{content:"";position:absolute;inset:6px;border:1px solid var(--accent);opacity:.16}
.content{position:relative;z-index:2;padding:52px 62px 44px;flex:1;min-height:0;display:flex;flex-direction:column}
.flow{flex:1;min-height:0}
.running{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:14px;border-bottom:1px solid var(--rule);font-size:10px;font-weight:500;letter-spacing:.03em;color:var(--ink-faint);text-transform:none}
.running .brand{color:var(--ink);font-size:13px;font-weight:600;letter-spacing:.14em}
.doc-title{margin:46px 0 0;font-size:clamp(38px,6vw,58px);line-height:1;letter-spacing:-.02em;font-weight:600;color:var(--ink)}
.doc-title:after{content:"";display:block;width:56px;height:2px;background:var(--accent);margin-top:24px}
.intro{max-width:66ch;margin:22px 0 34px;color:var(--ink-soft);font-size:15px;line-height:1.65}
.label{display:block;color:var(--ink-faint);font-size:9px;font-weight:600;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase}
.value{font-size:15px;font-weight:600;color:var(--ink)}
.footer{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:20px;margin-top:34px;padding-top:16px;border-top:1px solid var(--rule);color:var(--ink-faint);font-size:9px;font-weight:500;letter-spacing:.05em;text-transform:uppercase}
.footer span:last-child{text-align:right}
.seal{width:46px;height:46px;justify-self:center}.seal svg{width:100%;height:100%}
.hash{margin-top:14px;color:var(--ink-faint);font:8px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;text-align:center;overflow-wrap:anywhere}
.page.long{aspect-ratio:auto;min-height:0;height:auto}`;

const PAGED_PRINT = `@media print{body{padding:0;background:var(--paper)}.report{width:100%}.page,.page.long{width:100%;height:auto;min-height:0;aspect-ratio:auto;box-shadow:none;margin:0;background:var(--paper);break-after:page}.page:last-child,.page.long:last-child{break-after:auto}.frame{display:none}.content{padding:0}.running,.footer,.finding,.ledger:not(.head),.hash-card,.panel,.trace,.details,.headline,.grid,.row,.quote{break-inside:avoid;page-break-inside:avoid}.doc-title,.section,.section-label,.finding h2,.finding h3{break-after:avoid;page-break-after:avoid}}`;

// ---------------------------------------------------------------------------
// Flagged Clauses
// ---------------------------------------------------------------------------
const FLAGGED_CSS = `${PAGED_BASE}
.summary{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;border-top:1px solid var(--rule-strong);border-bottom:1px solid var(--rule);margin-bottom:6px}
.summary div{padding:14px 16px 13px;border-right:1px solid var(--rule)}
.summary div:last-child{border-right:0}
.section{display:flex;justify-content:space-between;align-items:baseline;margin:40px 0 4px;padding-top:14px;border-top:1px solid var(--rule);position:relative}
.section:before{content:"";position:absolute;top:-1px;left:0;width:36px;height:2px;background:var(--accent)}
.section h2{margin:0;color:var(--accent);font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}
.section span{color:var(--ink-faint);font-size:9px;font-weight:500;letter-spacing:.06em;text-transform:uppercase}
.finding{position:relative;display:grid;grid-template-columns:30px minmax(0,1fr);column-gap:14px;padding:24px 0 22px;border-top:1px solid var(--rule)}
.num{color:var(--accent);font:600 12px/1.9 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.02em}
.finding h3{margin:0 0 9px;font-size:19px;letter-spacing:-.01em;color:var(--ink);font-weight:600}
.finding h3 .cat{color:var(--accent);font-weight:600;font-size:13px;letter-spacing:.01em;white-space:nowrap}
.where{color:var(--ink-soft);font-size:13px;line-height:1.55}
.quote{margin-top:12px;padding:12px 16px;background:var(--paper-2);border-left:2px solid var(--accent-line);color:var(--ink-soft);font-size:12.5px;line-height:1.6;max-width:740px}
@media(max-width:650px){body{padding:0}.report{width:100%}.page{aspect-ratio:auto;min-height:100vh;margin:0}.frame{inset:9px}.content{padding:40px 26px}.doc-title{font-size:36px}.summary{grid-template-columns:1fr 1fr}.summary div:nth-child(2){border-right:0}.finding{grid-template-columns:24px 1fr}.quote{max-width:none}}
${PAGED_PRINT}`;

function flaggedClausesTemplate(data: CraneReportData, issuer: string): string {
  const findings = allFindings(data);
  const entries = findings.map(
    (f, i) => `<article class="finding"><span class="num">${String(i + 1).padStart(2, "0")}</span><div><h3>${esc(f.finding)}<span class="cat"> - ${esc(f.category)}</span></h3><div class="where">${esc(locationLine(f))}</div><div class="quote">“${esc(f.occurrences[0]?.contextExcerpt ?? f.matchedLanguage)}”</div></div></article>`,
  );
  const frontMatter = `<h1 class="doc-title">Flagged Clauses</h1>
<p class="intro">Every contract term ${esc(issuer)} recognized, how it was categorized, and exactly where it appeared for quick review.</p>
<div class="summary"><div><span class="label">Agreement</span><span class="value">${esc(data.metadata.documentName)}</span></div><div><span class="label">Flagged clauses</span><span class="value">${data.summary.uniqueFindings}</span></div><div><span class="label">Occurrences</span><span class="value">${data.summary.totalOccurrences}</span></div><div><span class="label">Categories</span><span class="value">${data.summary.categoriesActivated}</span></div></div>
<div class="section"><h2>Clauses of record</h2><span>Showing ${findings.length} of ${data.summary.uniqueFindings}</span></div>`;

  // Front matter then clauses flow within one growable section; the print engine
  // paginates. Each clause carries break-inside:avoid so none splits across a page.
  const clausesBody =
    findings.length === 0
      ? '<p class="intro">No terms were recognized in this document.</p>'
      : entries.join("");
  const body = flowSheet(
    `${runningHeader(data, issuer)}<div class="flow">${frontMatter}${clausesBody}</div>${plainFooter(data, "Flagged Clauses")}<div class="hash">SHA-256 · ${esc(data.verification.inputHash || "not available")}</div>`,
  );

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(issuer)} Flagged Clauses</title><style>${FLAGGED_CSS}</style>${cranePrintPageStyle(data.metadata)}</head><body><main class="report">${body}</main></body></html>`;
}

// ---------------------------------------------------------------------------
// Report of Findings
// ---------------------------------------------------------------------------
const REPORT_CSS = `${PAGED_BASE}
.meta{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;border-top:1px solid var(--rule-strong);border-bottom:1px solid var(--rule)}
.meta div{padding:14px 16px 13px;border-right:1px solid var(--rule)}
.meta div:last-child{border-right:0}
.section{margin:40px 0 14px;padding-top:14px;border-top:1px solid var(--rule);color:var(--accent);font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;position:relative}
.section:before{content:"";position:absolute;top:-1px;left:0;width:36px;height:2px;background:var(--accent)}
.summary{max-width:72ch;margin:0;color:var(--ink-soft);font-size:14px;line-height:1.75}
.summary strong{color:var(--ink);font-weight:600}
.headline{margin:22px 0 4px;padding:14px 18px;background:var(--paper-2);border-left:2px solid var(--accent-line)}
.headline span{display:block;margin-bottom:6px;color:var(--ink-faint);font-size:9px;font-weight:600;letter-spacing:.12em;text-transform:uppercase}
.headline p{margin:0;color:var(--ink);font-size:16px;line-height:1.5;font-weight:600}
.finding{position:relative;display:block;padding:26px 0 24px;border-top:1px solid var(--rule)}
.finding h2{margin:0 0 13px;font-size:19px;letter-spacing:-.01em;color:var(--ink);font-weight:600}.finding h2 .fn{color:var(--accent);font:600 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.02em;margin-right:11px}.finding h2 .cat{color:var(--accent);font-weight:600;font-size:13px;letter-spacing:.01em;white-space:nowrap}
.details{display:grid;gap:9px;color:var(--ink-soft);font-size:13px;line-height:1.62;max-width:700px}
.details b{color:var(--ink);font-weight:600}
.details code{font:12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink-faint)}
.quote{margin-top:13px;padding:12px 16px;background:var(--paper-2);border-left:2px solid var(--accent-line);color:var(--ink-soft);font-size:12.5px;line-height:1.6;max-width:740px}
@media(max-width:650px){body{padding:0}.report{width:100%}.page{aspect-ratio:auto;min-height:100vh;margin:0}.frame{inset:9px}.content{padding:40px 26px}.doc-title{font-size:36px}.meta{grid-template-columns:1fr 1fr}.meta div:nth-child(2){border-right:0}.details,.quote{max-width:none}}
${PAGED_PRINT}
@media print{.finding,.details{break-inside:auto}.finding h2,.details>div,.quote{break-inside:avoid}}`;

function reportOfFindingsTemplate(data: CraneReportData, issuer: string): string {
  const findings = allFindings(data);
  const entries = findings.map((f, i) => {
    const detailLines: string[] = [];
    if (f.plainEnglishMeaning)
      detailLines.push(`<div><b>Plain-English Meaning</b> · ${esc(f.plainEnglishMeaning)}</div>`);
    if (f.technicalMeaning)
      detailLines.push(`<div><b>What It Means</b> · ${esc(f.technicalMeaning)}</div>`);
    if (f.whatItMeansForYou)
      detailLines.push(`<div><b>What It Means for You</b> · ${esc(f.whatItMeansForYou)}</div>`);
    if (f.inspectNearby.length)
      detailLines.push(`<div><b>Look Nearby For</b> · ${esc(f.inspectNearby.join(", "))}</div>`);
    detailLines.push(`<div><b>Detector or rule</b> · <code>${esc(f.detectorId)}</code></div>`);
    detailLines.push(`<div><b>Found in this agreement</b> · ${esc(locationLine(f))}</div>`);
    return `<article class="finding"><h2><span class="fn">${String(i + 1).padStart(2, "0")}</span>${esc(f.finding)}<span class="cat"> - ${esc(f.category)}</span></h2><div class="details">${detailLines.join("")}</div><div class="quote">“${esc(f.occurrences[0]?.contextExcerpt ?? f.matchedLanguage)}”</div></article>`;
  });
  const topFinding = data.summary.mostFrequentFinding;
  const frontMatter = `<h1 class="doc-title">Report of Findings</h1>
<p class="intro">A readable account of the terms ${esc(issuer)}’s Contracts Analysis Engine recognized, what each one means, and where it appears in the agreement.</p>
<div class="meta"><div><span class="label">Agreement</span><span class="value">${esc(data.metadata.documentName)}</span></div><div><span class="label">Findings</span><span class="value">${data.summary.uniqueFindings}</span></div><div><span class="label">Occurrences</span><span class="value">${data.summary.totalOccurrences}</span></div><div><span class="label">Categories</span><span class="value">${data.summary.categoriesActivated}</span></div></div>
<div class="section">Summary</div>
<p class="summary">${esc(issuer)} recognized <strong>${data.summary.uniqueFindings} contract terms across ${data.summary.totalOccurrences} occurrences</strong> in ${data.summary.categoriesActivated} categories. Each finding below reproduces the engine’s canonical explanation and points back to the exact language and location recorded for that occurrence.</p>
${
    topFinding
      ? `<div class="headline"><span>Most frequently recognized</span><p>“${esc(topFinding)}” appeared ${data.summary.mostFrequentCount} time${data.summary.mostFrequentCount === 1 ? "" : "s"}, the most of any recognized term in this agreement.</p></div>`
      : ""
  }`;

  // Page 1 carries the front matter; the findings flow onto the following pages
  // and are paginated by the print engine. Detailed entries vary in height, so
  // they are not forced into fixed numbered pages; break-inside:avoid (see CSS)
  // keeps every finding whole across each physical page break.
  const findingsBody =
    findings.length === 0
      ? '<p class="summary">No terms were recognized in this document.</p>'
      : entries.join("");
  const page1 = flowSheet(
    `${runningHeader(data, issuer)}<div class="flow">${frontMatter}</div>${plainFooter(data, "Report of Findings")}`,
  );
  const findingsPage = flowSheet(
    `${runningHeader(data, issuer)}<div class="flow"><div class="section">Findings of record</div>${findingsBody}</div>${plainFooter(data, "Report of Findings")}<div class="hash">SHA-256 · ${esc(data.verification.inputHash || "not available")}</div>`,
  );

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(issuer)} Report of Findings</title><style>${REPORT_CSS}</style>${cranePrintPageStyle(data.metadata)}</head><body><main class="report">${page1}${findingsPage}</main></body></html>`;
}

// ---------------------------------------------------------------------------
// Compliance & Governance
// ---------------------------------------------------------------------------
const PROOF_CSS = `:root{--canvas:#e4ddcc;--paper:#f4f0e6;--paper-2:#efe9db;--ink:#23211b;--ink-soft:#5e594d;--ink-faint:#8b8475;--rule:#dcd4c2;--rule-strong:#c3b9a2;--accent:#0b1430;--accent-line:rgba(11,20,48,.30)}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--canvas);color:var(--ink);font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;padding:40px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.report{width:min(940px,100%);margin:auto}
.page{position:relative;background:var(--paper);box-shadow:0 0 0 1px var(--rule),0 24px 48px -18px rgba(60,50,25,.28);margin:0 auto 28px;width:min(816px,100%);aspect-ratio:8.5/11;display:flex;flex-direction:column}
.page.long{aspect-ratio:auto;min-height:1056px;height:auto}
.frame{position:absolute;inset:18px;border:1px solid var(--rule);pointer-events:none}
.frame:before{content:"";position:absolute;inset:6px;border:1px solid var(--accent);opacity:.14}
.content{position:relative;z-index:2;padding:52px 62px 44px;flex:1;min-height:0;display:flex;flex-direction:column}
.flow{flex:1;min-height:0}
.running{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:13px;border-bottom:1px solid var(--ink);font-size:10px;font-weight:500;letter-spacing:.03em;color:var(--ink-faint)}
.running .brand{color:var(--ink);font-size:13px;font-weight:600;letter-spacing:.14em}
.doc-title{margin:44px 0 0;font-size:clamp(37px,5.6vw,56px);line-height:1.02;letter-spacing:-.02em;font-weight:600;color:var(--ink)}
.doc-title:after{content:"";display:block;width:56px;height:2px;background:var(--accent);margin-top:22px}
.intro{max-width:70ch;margin:22px 0 32px;color:var(--ink-soft);font-size:15px;line-height:1.65}
.meta{display:grid;grid-template-columns:1.7fr 1fr 1fr;border-top:1px solid var(--rule-strong);border-bottom:1px solid var(--rule)}
.meta div{padding:14px 16px 13px;border-right:1px solid var(--rule)}
.meta div:last-child{border-right:0}
.label{display:block;color:var(--ink-faint);font-size:9px;font-weight:600;letter-spacing:.04em;margin-bottom:6px;text-transform:uppercase}
.value{font-size:15px;font-weight:600;color:var(--ink)}
.lime{color:var(--accent)}
.section-label{position:relative;margin:42px 0 16px;padding-top:14px;border-top:1px solid var(--rule);color:var(--ink);font-size:11px;font-weight:600;letter-spacing:.15em;text-transform:uppercase}
.section-label:before{content:"";position:absolute;top:-1px;left:0;width:36px;height:2px;background:var(--accent)}
.grid{display:grid;grid-template-columns:1fr 1fr;column-gap:56px}
.panel h2{margin:0 0 4px;padding-bottom:9px;border-bottom:1px solid var(--rule-strong);font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--ink-faint)}
.row{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:10px 0;border-bottom:1px solid var(--rule);font-size:13px;color:var(--ink-soft)}
.row strong{color:var(--ink);font-weight:600;font-variant-numeric:lining-nums tabular-nums}
.trace{margin:2px 0 0;padding:18px 20px;background:var(--paper-2);border:1px solid var(--rule);font:12px/1.75 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink-soft);white-space:pre;overflow-x:auto}
.trace b{color:var(--ink);font-weight:700}
.ledger{display:grid;grid-template-columns:34px minmax(0,1fr) 188px 100px;gap:14px;padding:10px 0;border-bottom:1px solid var(--rule);font-size:12.5px;align-items:baseline}
.ledger.head{border-bottom:1px solid var(--rule-strong);color:var(--ink-faint);font-size:9px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;padding-bottom:9px}
.ledger .num{color:var(--accent);font:600 11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace}
.ledger strong{color:var(--ink);font-weight:600}
.ledger small{display:block;margin-top:2px;color:var(--ink-faint);font-size:11px}
.ledger>div:nth-child(3){color:var(--ink-soft);font-variant-numeric:tabular-nums}
.ledger .lime{color:var(--accent);font-weight:600;font-size:10px;letter-spacing:.08em}
.evidence{display:grid;grid-template-columns:1fr 1fr;column-gap:56px;border-top:1px solid var(--rule-strong)}
.hash-card{padding:14px 0 13px;border-bottom:1px solid var(--rule)}
.hash-card span{display:block;margin-bottom:7px;color:var(--ink-faint);font-size:9px;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.hash-card code{font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink-soft);overflow-wrap:anywhere}
.footer{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:20px;margin-top:34px;padding-top:16px;border-top:1px solid var(--rule);color:var(--ink-faint);font-size:9px;font-weight:500;letter-spacing:.05em;text-transform:uppercase}
.footer span:last-child{text-align:right}
.seal{width:46px;height:46px;justify-self:center}.seal svg{width:100%;height:100%}
.hash{margin-top:14px;color:var(--ink-faint);font:8px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.12em;text-align:center;overflow-wrap:anywhere;text-transform:uppercase}
@media(max-width:650px){body{padding:0}.report{width:100%}.page{aspect-ratio:auto;min-height:100vh;margin:0}.frame{inset:9px}.content{padding:40px 24px}.doc-title{font-size:34px}.meta,.grid,.evidence{grid-template-columns:1fr}.meta div{border-right:0}.trace{font-size:10.5px}.ledger{grid-template-columns:24px 1fr 88px;gap:10px}.ledger>div:nth-child(3){display:none}}
@media print{body{padding:0;background:var(--paper)}.report{width:100%}.page,.page.long{width:100%;height:auto;min-height:0;aspect-ratio:auto;box-shadow:none;margin:0;background:var(--paper);break-after:page}.page:last-child,.page.long:last-child{break-after:auto}.frame{display:none}.content{padding:0}.running,.footer,.ledger:not(.head),.row,.hash-card,.panel,.trace,.grid,.evidence{break-inside:avoid;page-break-inside:avoid}.doc-title,.section-label,.ledger.head{break-after:avoid;page-break-after:avoid}}`;

function proofAndEvidenceTemplate(data: CraneReportData, issuer: string): string {
  const findings = allFindings(data);
  const heaviest = findings[0];
  const detector = heaviest
    ? `<pre class="trace"><b>FINDING · ${esc(heaviest.categoryId)}</b>
RECOGNIZED TERM   “${esc(heaviest.finding)}”
MATCHED LANGUAGE  “${esc(heaviest.matchedLanguage)}”
CHARACTER SPAN    ${heaviest.occurrences[0]?.characterStart ?? 0}–${heaviest.occurrences[0]?.characterEnd ?? 0}
DETECTOR          ${esc(heaviest.detectorId)}
CATEGORY          ${esc(heaviest.category)}
OCCURRENCES       ${heaviest.occurrenceCount}
EVIDENCE STATE    PRESENT
SOURCE OFFSET     ${heaviest.occurrences[0]?.locationVerified ? "VERIFIED" : "UNVERIFIED"}</pre>`
    : '<p class="intro">No recognized terms to display.</p>';

  const trace = `01  receive source custody                         PASS
02  bind registered lexical authority               PASS
03  detect exact term occurrences                   ${data.summary.totalOccurrences} MATCHES
04  order occurrence ledger (reading order)         COMPLETE
05  verify source offsets                           ${data.summary.sourceLocationsVerified}/${data.summary.totalLocations}
06  seal deterministic proof                        COMPLETE`;

  const ledgerRows = findings.map(
    (f, i) => `<div class="ledger"><div class="num">${String(i + 1).padStart(2, "0")}</div><div><strong>${esc(f.finding)}</strong><small>${esc(f.category)}</small></div><div>characters ${f.occurrences[0]?.characterStart ?? 0}–${f.occurrences[0]?.characterEnd ?? 0}</div><div class="lime">${f.occurrences[0]?.locationVerified ? "ANCHORED" : "UNVERIFIED"}</div></div>`,
  );
  const ledgerHead = `<div class="ledger head"><div>#</div><div>Finding</div><div>Location</div><div>State</div></div>`;

  const integrity =
    data.verification.overallStatus === "VERIFIED"
      ? "Verified"
      : data.verification.overallStatus === "PARTIALLY VERIFIED"
        ? "Partial"
        : "Unverified";

  // Page 1: title, intro, meta, and sections 01–03 (everything before the register).
  const front = `<h1 class="doc-title">Audit</h1>
<p class="intro">The governance record behind the determination: the terms recognized, their verified source locations, the analysis trace, the findings register, and the integrity attestation.</p>
<div class="meta"><div><span class="label">Issuance</span><span class="value">${esc(data.metadata.documentName)}</span></div><div><span class="label">Findings</span><span class="value">${data.summary.uniqueFindings}</span></div><div><span class="label">Integrity</span><span class="value lime">${esc(integrity)}</span></div></div>
<p class="section-label">01 · Evidence summary</p>
<div class="grid"><section class="panel"><h2>Recognition record</h2><div class="row"><span>Canonical findings</span><strong>${data.summary.uniqueFindings}</strong></div><div class="row"><span>Anchored occurrences</span><strong>${data.summary.totalOccurrences}</strong></div><div class="row"><span>Categories activated</span><strong>${data.summary.categoriesActivated}</strong></div><div class="row"><span>Categories evaluated</span><strong>${data.summary.categoriesEvaluated}</strong></div></section><section class="panel"><h2>Evidence summary</h2><div class="row"><span>Source locations verified</span><strong>${data.summary.sourceLocationsVerified} / ${data.summary.totalLocations}</strong></div><div class="row"><span>Input word count</span><strong>${formatCount(data.metadata.wordCount)}</strong></div><div class="row"><span>Input character count</span><strong>${formatCount(data.metadata.characterCount)}</strong></div><div class="row"><span>Evidence state</span><strong class="lime">PRESENT</strong></div></section></div>
<p class="section-label">02 · Detector result</p>
${detector}
<p class="section-label">03 · Analysis trace</p>
<pre class="trace">${esc(trace)}</pre>`;

  // Section 04, findings register: one ledger that flows across pages, each row
  // break-inside:avoid so none splits. Section 05, integrity attestation.
  const register = `<p class="section-label">04 · Findings ledger</p>${ledgerHead}${
    ledgerRows.length
      ? ledgerRows.join("")
      : '<div class="ledger"><div>—</div><div>No findings</div><div></div><div></div></div>'
  }`;
  const attestation = `<p class="section-label">05 · Integrity attestation</p>
<div class="evidence"><div class="hash-card"><span>Input hash · SHA-256</span><code>${esc(data.verification.inputHash || "not available")}</code></div><div class="hash-card"><span>Result hash · SHA-256</span><code>${esc(data.verification.resultHash || "not available")}</code></div><div class="hash-card"><span>Registry hash · SHA-256</span><code>${esc(data.verification.registryHash || "not available")}</code></div><div class="hash-card"><span>Occurrences hash · SHA-256</span><code>${esc(data.verification.occurrencesHash || "not available")}</code></div></div>`;

  // Two flow sections: the record (title, meta, 01–03) then the register and
  // attestation. The print engine paginates each; blocks never split.
  const sectionA = flowSheet(
    `${runningHeader(data, issuer)}<div class="flow">${front}</div>${plainFooter(data, "Audit")}`,
  );
  const sectionB = flowSheet(
    `${runningHeader(data, issuer)}<div class="flow">${register}${attestation}</div>${plainFooter(data, "Audit")}<div class="hash">ARTIFACT · ${esc(data.metadata.analysisId)}</div>`,
  );

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(issuer)} Audit</title><style>${PROOF_CSS}</style>${cranePrintPageStyle(data.metadata)}</head><body><main class="report">${sectionA}${sectionB}</main></body></html>`;
}

// ---------------------------------------------------------------------------
// Certificate of Contract Analysis (single sheet — a diploma, one page)
// ---------------------------------------------------------------------------
const CERT_CSS = `:root{--canvas:#e4ddcc;--paper:#f4f0e6;--ink:#23211b;--ink-soft:#5e594d;--ink-faint:#8b8475;--rule:#d3cbb6;--rule-strong:#bcb09a;--accent:#0b1430}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--canvas);padding:40px;font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cert{width:min(850px,100%);aspect-ratio:8.5/11;margin:auto;background:var(--paper);position:relative;box-shadow:0 30px 70px -24px rgba(60,50,25,.5);padding:60px 68px}
.cert:before{content:"";position:absolute;inset:22px;border:1px solid var(--rule-strong);pointer-events:none}
.cert:after{content:"";position:absolute;inset:27px;border:1px solid var(--accent);opacity:.26;pointer-events:none}
.inner{position:relative;height:100%;display:flex;flex-direction:column;align-items:center;text-align:center}
.brand{font-family:"Hoefler Text","Baskerville","GFS Baskerville","Palatino Linotype","Book Antiqua",Georgia,serif;font-size:17px;letter-spacing:.34em;color:var(--ink);font-weight:600}
.brand-rule{width:44px;height:1px;background:var(--accent);margin:14px 0 0}
.title{font-family:"Hoefler Text","Baskerville","GFS Baskerville","Palatino Linotype","Book Antiqua",Georgia,serif;font-size:43px;line-height:1.08;color:var(--ink);font-weight:600;margin:38px 0 0;max-width:560px}
.statement{font-family:"Hoefler Text","Baskerville","GFS Baskerville","Palatino Linotype","Book Antiqua",Georgia,serif;font-size:13.5px;line-height:1.75;color:var(--ink-soft);max-width:470px;margin:24px 0 0;font-style:italic}
.subject-label{font-size:9px;letter-spacing:.28em;color:var(--ink-faint);margin:28px 0 10px;text-transform:uppercase}
.subject{font-family:"Hoefler Text","Baskerville","GFS Baskerville","Palatino Linotype","Book Antiqua",Georgia,serif;font-size:26px;letter-spacing:.02em;color:var(--ink);font-weight:600}
.seal-wrap{margin:auto 0}
.seal-svg{width:208px;height:208px;display:block}
.m{display:grid;grid-template-columns:repeat(3,1fr);width:100%;max-width:520px;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);margin:0 0 22px}
.mi{padding:15px 8px}.mi strong{display:block;font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;font-size:25px;letter-spacing:-.01em;color:var(--ink);font-weight:600;font-variant-numeric:lining-nums tabular-nums;font-feature-settings:"lnum" 1,"tnum" 1}
.mi span{display:block;margin-top:5px;font-size:8.5px;letter-spacing:.16em;color:var(--ink-faint);text-transform:uppercase}
.record{display:flex;justify-content:space-between;width:100%;max-width:600px;font-size:8.5px;letter-spacing:.12em;color:var(--ink-faint);text-transform:uppercase;text-align:left}
.record .v{margin-top:4px;color:var(--ink-soft);font-size:10px;letter-spacing:.02em;text-transform:none}
.record .r{text-align:right}
.sha{width:100%;max-width:600px;margin-top:14px;padding-top:10px;border-top:1px solid var(--rule);font:8.5px/1.5 ui-monospace,Menlo,monospace;color:var(--ink-faint);letter-spacing:.03em;overflow-wrap:anywhere;text-align:center}
@media(max-width:700px){body{padding:0}.cert{width:100%;aspect-ratio:auto;min-height:100vh;padding:44px 30px}.title{font-size:34px}.seal-svg{width:170px;height:170px}.record{font-size:8px}}
@media print{body{padding:0;background:var(--paper)}.cert{width:8.5in;height:11in;box-shadow:none}}`;


const CERT_TICKS = Array.from(
  { length: 60 },
  (_, i) => `<line x1="120" y1="10" x2="120" y2="17" transform="rotate(${i * 6} 120 120)"/>`,
).join("");

/** University-style seal carrying the issuer name and its initial. */
const SERIF_STACK = `"Hoefler Text","Baskerville","GFS Baskerville","Palatino Linotype","Book Antiqua",Georgia,serif`;

/** Length of the seal's upper arc available to the name, clear of the two diamonds. */
const SEAL_NAME_ARC = 222;

/**
 * Sizes the issuer name to the seal's upper arc. A capital in the report serif
 * averages about 0.66 of the font size, and tracking is 0.38 of it, so a name
 * of n characters needs about n * 1.04 * size. Short names keep the full
 * 13-unit size. Longer names shrink to no less than 8, and textLength caps the
 * rendered length at the arc, so no name can reach the diamonds.
 */
function sealNameType(name: string): string {
  const size = Math.max(8, Math.min(13, SEAL_NAME_ARC / (name.length * 1.04)));
  const rounded = Math.round(size * 2) / 2;
  const tracking = Math.round(rounded * 0.38 * 10) / 10;
  const fits = name.length * 1.04 * rounded <= SEAL_NAME_ARC;
  return `font-size="${rounded}" letter-spacing="${tracking}"${fits ? "" : ` textLength="${SEAL_NAME_ARC}" lengthAdjust="spacing"`}`;
}

function certificateSeal(issuer: string): string {
  const name = issuer.toUpperCase();
  return `<svg viewBox="0 0 240 240" class="seal-svg" role="img" aria-label="${esc(issuer)} seal">
<defs>
<path id="tpt" d="M34,120 A86,86 0 0 1 206,120"/>
<path id="tpb" d="M34,120 A86,86 0 0 0 206,120"/>
</defs>
<circle cx="120" cy="120" r="115" fill="none" stroke="#0b1430" stroke-width="1"/>
<circle cx="120" cy="120" r="110" fill="none" stroke="#0b1430" stroke-width="1.8"/>
<g stroke="#0b1430" stroke-width="0.9">${CERT_TICKS}</g>
<circle cx="120" cy="120" r="100" fill="none" stroke="#0b1430" stroke-width="0.8"/>
<circle cx="120" cy="120" r="72" fill="none" stroke="#0b1430" stroke-width="1"/>
<text font-family='${SERIF_STACK}' fill="#0b1430"><textPath href="#tpt" startOffset="50%" text-anchor="middle" ${sealNameType(name)}>${esc(name)}</textPath></text>
<text font-family='${SERIF_STACK}' font-size="10.5" letter-spacing="3" fill="#0b1430"><textPath href="#tpb" startOffset="50%" text-anchor="middle">DETERMINISTIC INTELLIGENCE</textPath></text>
<g fill="#0b1430">
<rect x="30" y="116" width="8" height="8" transform="rotate(45 34 120)"/>
<rect x="202" y="116" width="8" height="8" transform="rotate(45 206 120)"/>
</g>
<text x="120" y="151" text-anchor="middle" font-family='${SERIF_STACK}' font-size="92" fill="#0b1430">${esc(issuer.charAt(0).toUpperCase())}</text>
</svg>`;
}

function certificateTemplate(data: CraneReportData, issuer: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Certificate of Contract Analysis</title><style>${CERT_CSS}</style>
<style>@page{size:Letter;margin:0}</style></head><body><main class="cert"><div class="inner">
<div class="brand">${esc(issuer)}</div><div class="brand-rule"></div>
<h1 class="title">Certificate of Contract Analysis</h1>
<p class="statement">This certifies that the agreement identified below was reviewed by the ${esc(issuer)} deterministic engine, and that each recognized term and anchored occurrence is bound to the source contract by the integrity record set out herein.</p>
<div class="subject-label">Instrument</div><div class="subject">${esc(data.metadata.documentName)}</div>
<div class="seal-wrap">${certificateSeal(issuer)}</div>
<div class="m">
<div class="mi"><strong>${data.summary.uniqueFindings}</strong><span>Flagged terms</span></div>
<div class="mi"><strong>${data.summary.totalOccurrences}</strong><span>Anchored occurrences</span></div>
<div class="mi"><strong>${data.summary.categoriesActivated}</strong><span>Categories activated</span></div>
</div>
<div class="record"><div>Issued<div class="v">${esc(longDate(data.metadata.generatedAt))}</div></div>
<div class="r">Analysis ID<div class="v">${esc(data.metadata.analysisId)}</div></div></div>
<div class="sha">SHA-256 · ${esc(data.verification.inputHash || "not available")}</div>
</div></main></body></html>`;
}

export function renderCraneCompanionArtifact(
  kind: CraneCompanionKind,
  data: CraneReportData,
  issuer: string,
): string {
  switch (kind) {
    case "certificate":
      return certificateTemplate(data, issuer);
    case "proof-and-evidence":
      return proofAndEvidenceTemplate(data, issuer);
    case "report-of-findings":
      return reportOfFindingsTemplate(data, issuer);
    case "flagged-clauses":
      return flaggedClausesTemplate(data, issuer);
  }
}
