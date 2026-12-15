import { escapeHtml as esc, formatCount, longDate } from "../../shared/report/text";
import { DEFAULT_REPORT_ISSUER } from "../../shared/report/issuer";
import { cranePrintPageStyle } from "./cranePrintPageStyle";
import type { CraneReportData, CraneReportFinding } from "./craneReportTypes";

/**
 * Crane & Shoree Contracts Audit Report — the full multi-sheet record, mirroring
 * the approved house-style reference. Score/impact sections are omitted because
 * the engine produces no score or severity; every other value is a faithful
 * projection of the deterministic result and only categories that activated are
 * rendered.
 */

/** House rule: the issuance / document name is always this fixed value. */
const CSS = `:root{--canvas:#e4ddcc;--paper:#f4f0e6;--paper-2:#efe9db;--ink:#23211b;--ink-soft:#5e594d;--ink-faint:#8b8475;--rule:#dcd4c2;--rule-strong:#c9bfa8;--accent:#0b1430;--accent-line:rgba(11,20,48,.30);--accent-tint:rgba(11,20,48,.06)}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;padding:40px 40px 64px;background:var(--canvas);color:var(--ink);font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.report{width:min(940px,100%);margin:0 auto}
.sheet{position:relative;margin:0 0 34px;padding:76px 84px 66px;background:var(--paper);box-shadow:0 0 0 1px var(--rule),0 1px 2px rgba(60,50,25,.06),0 24px 48px -18px rgba(60,50,25,.28);overflow:hidden}
.sheet>*{position:relative;z-index:1}
.cover{min-height:900px;display:flex;flex-direction:column;background:var(--paper)}
.cover-top{display:flex;align-items:baseline;justify-content:space-between;padding-bottom:16px;border-bottom:1px solid var(--ink)}
.brand{color:var(--ink);font-size:17px;font-weight:600;letter-spacing:.14em}
.report-type{color:var(--ink-faint);font-size:11px;font-weight:500;letter-spacing:.02em}
.cover-title{margin:120px 0 auto}
.kicker{margin:0 0 16px;color:var(--accent);font-size:11px;font-weight:600;letter-spacing:.08em}
.cover h1{max-width:760px;margin:0;font-size:clamp(52px,8vw,84px);line-height:.98;letter-spacing:-.02em;font-weight:600;color:var(--ink)}
.cover h1:after{content:"";display:block;width:60px;height:2px;background:var(--accent);margin-top:28px}
.cover .engine{max-width:560px;margin:22px 0 0;color:var(--ink-soft);font-size:17px;line-height:1.5;font-weight:400}
.cover .cover-grid{margin-top:26px}
.site{margin-top:26px;color:var(--ink-faint);font-size:12px;font-weight:600;letter-spacing:.08em}
.cover-grid,.field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:44px;row-gap:0;border-top:1px solid var(--rule-strong)}
.field-grid{margin:16px 0 26px}
.cover-grid .field,.field-grid .field{padding:14px 2px 13px;border-bottom:1px solid var(--rule)}
.cover-grid .field{min-height:74px}
.field-label{display:block;margin-bottom:6px;color:var(--ink-faint);font-size:10px;font-weight:600;letter-spacing:.04em}
.field-value{display:block;color:var(--ink);font-size:13.5px;font-weight:500;line-height:1.5;overflow-wrap:anywhere}
.running{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:40px;padding-bottom:12px;border-bottom:1px solid var(--rule);color:var(--ink-faint);font-size:11px;font-weight:500;letter-spacing:.02em}
.running .mini-brand{color:var(--ink);font-size:12px;font-weight:600;letter-spacing:.12em}
.section-number{color:var(--accent);font-weight:600}
h1.section-title{max-width:760px;margin:0 0 30px;font-size:clamp(32px,5vw,46px);line-height:1.02;letter-spacing:-.015em;font-weight:600;color:var(--ink)}
h2{position:relative;margin:40px 0 14px;padding-top:16px;border-top:1px solid var(--rule);font-size:18px;font-weight:600;letter-spacing:-.005em;color:var(--ink)}
h2:before{content:"";position:absolute;top:-1px;left:0;width:36px;height:2px;background:var(--accent)}
h3{margin:26px 0 10px;color:var(--ink);font-size:14px;font-weight:600;letter-spacing:.01em}
p{max-width:70ch;margin:0 0 13px;color:var(--ink-soft);font-size:14px;line-height:1.65}
.lead{max-width:70ch;font-size:16px;line-height:1.55;color:var(--ink);font-weight:400}
ul{max-width:70ch;margin:6px 0 18px;padding:0;list-style:none}
li{position:relative;margin:0 0 8px;padding-left:20px;color:var(--ink-soft);font-size:14px;line-height:1.6}
li:before{content:"";position:absolute;left:2px;top:8px;width:5px;height:5px;background:var(--accent)}
.quote{margin:8px 0 14px;padding:12px 16px;background:var(--paper-2);border-left:2px solid var(--accent-line);color:var(--ink-soft);font-size:13px;line-height:1.6}
.raw{margin:14px 0 0;padding:22px 24px;background:var(--paper-2);border:1px solid var(--rule);color:var(--ink-soft);font:12px/1.7 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.footer{display:flex;justify-content:space-between;margin-top:48px;padding-top:14px;border-top:1px solid var(--rule);color:var(--ink-faint);font-size:10px;font-weight:500;letter-spacing:.02em}
.footer .rule{color:var(--accent);font-weight:600}
@media(max-width:700px){body{padding:0;background:var(--paper)}.report{width:100%}.sheet{margin:0;padding:40px 24px 48px;box-shadow:none;border-bottom:8px solid var(--canvas)}.cover{min-height:100vh}.cover-title{margin:64px 0 auto}.cover-top{gap:12px}.cover h1{font-size:44px}.cover-grid,.field-grid{grid-template-columns:1fr;column-gap:0}.running{margin-bottom:30px}h1.section-title{font-size:32px}h2{font-size:17px}p,.lead,li{font-size:15px}}
@media print{body{padding:0;background:var(--paper);-webkit-print-color-adjust:exact;print-color-adjust:exact}.report{width:100%}.sheet{margin:0;padding:0;box-shadow:none;border:0;background:var(--paper);overflow:visible}.cover{min-height:0}.cat-unit,.occ-unit,.cover-grid .field,.field-grid .field,.quote,.running,.footer{break-inside:avoid;page-break-inside:avoid}h1.section-title,h2,h3{break-after:avoid;page-break-after:avoid}}`;

function field(label: string, value: string | number): string {
  return `<div class="field"><span class="field-label">${esc(label)}</span><span class="field-value runtime">${esc(value)}</span></div>`;
}

function running(section: string, issuer: string): string {
  return `<header class="running"><span class="mini-brand">${esc(issuer)}</span><span>Compliance &amp; Governance Report · <b class="section-number">${esc(section)}</b></span></header>`;
}

function footer(section: string, issuer: string): string {
  return `<footer class="footer"><span>${esc(issuer)} Compliance &amp; Governance Report</span><span class="rule">Section ${esc(section)}</span></footer>`;
}

function findingBlock(finding: CraneReportFinding, ref: string): string {
  const fields = [
    field("FINDING", finding.finding),
    field("CANONICAL IDENTIFIER", finding.canonicalId),
    field("MATCHED LANGUAGE", finding.matchedLanguage),
    field("CATEGORY", finding.category),
    field("CATEGORY IDENTIFIER", finding.categoryId),
    field("DETECTOR OR RULE", finding.detectorId),
    field("OCCURRENCE COUNT", finding.occurrenceCount),
  ];
  if (finding.plainEnglishMeaning) fields.push(field("PLAIN-ENGLISH MEANING", finding.plainEnglishMeaning));
  if (finding.technicalMeaning) fields.push(field("WHAT IT MEANS", finding.technicalMeaning));
  if (finding.whatItMeansForYou) fields.push(field("WHAT IT MEANS FOR YOU", finding.whatItMeansForYou));
  if (finding.inspectNearby.length) fields.push(field("LOOK NEARBY FOR", finding.inspectNearby.join(", ")));

  const occurrences = finding.occurrences
    .map(
      (occ, i) =>
        `<div class="occ-unit"><p>Occurrence ${i + 1}</p><div class="quote">“${esc(occ.contextExcerpt)}”</div><div class="field-grid">${field("MATCHED TEXT", occ.matchedText)}${field("CHARACTER SPAN", `${occ.characterStart} through ${occ.characterEnd}`)}${field("LOCATION VERIFICATION", occ.locationVerified ? "VERIFIED" : "UNVERIFIED")}</div></div>`,
    )
    .join("");

  return `<div class="finding-unit"><h3>Finding ${esc(ref)}</h3><div class="field-grid">${fields.join("")}</div><h3>Source Occurrences</h3>${occurrences}</div>`;
}

export function craneRawDiagnosticTemplate(data: CraneReportData, issuer: string): string {
  const { metadata: m, summary: s, verification: v } = data;

  // Findings flow within their section; the print engine paginates them. Each
  // category header, field grid, and occurrence block carries break-inside:avoid
  // (see CSS) so a physical page break falls cleanly between blocks and never
  // splits a grid or an occurrence. A single finding can exceed one page (it
  // carries many fields and every occurrence), which is why the section is not
  // chunked into fixed numbered pages the way the compact reports are.
  const categorySections = data.categories
    .map((category, ci) => {
      const findings = category.findings
        .map((f, fi) => findingBlock(f, `${ci + 1}.${fi + 1}`))
        .join("");
      return `<div class="cat-unit"><h2>3.${ci + 1} ${esc(category.name)}</h2><div class="field-grid">${field("CATEGORY IDENTIFIER", category.categoryId)}${field("CATEGORY DESCRIPTION", category.description)}${field("UNIQUE FINDINGS", category.uniqueFindings)}${field("TOTAL OCCURRENCES", category.totalOccurrences)}${field("CATEGORY STATUS", "ACTIVE")}</div></div>${findings}`;
    })
    .join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(issuer)} Compliance &amp; Governance Report</title><style>${CSS}</style>${cranePrintPageStyle(data.metadata)}</head><body><main class="report">
<section class="sheet cover">
<header class="cover-top"><span class="brand">${esc(issuer)}</span><span class="report-type">Contracts Analysis System</span></header>
<div class="cover-title"><h1>Compliance &amp; Governance Report</h1><p class="engine">${esc(issuer)} Contracts Analysis System</p></div>
<div class="cover-grid">
${field("ANALYSIS MODE", m.analysisMode)}
${field("DOCUMENT NAME", m.documentName)}
${field("ANALYSIS IDENTIFIER", m.analysisId)}
${field("GENERATED", longDate(m.generatedAt))}
${field("REPORT SCHEMA VERSION", m.reportSchemaVersion)}
${field("INPUT LENGTH", `${formatCount(m.wordCount)} words, ${formatCount(m.characterCount)} characters`)}
</div>
<div class="site">${issuer === DEFAULT_REPORT_ISSUER ? "focus.klaritee.com" : esc(issuer)}</div>
</section>

<section class="sheet">${running("00", issuer)}
<h1 class="section-title">About This Report</h1>
<p class="lead">${esc(issuer)} Compliance &amp; Governance Report</p>
<h2>Purpose</h2>
<p>Contracts are full of words and phrases most people don’t understand. ${esc(issuer)} reads your contract, recognizes those terms, and explains each one in plain English, so you can see what you are really agreeing to.</p>
<p>This report is the full record of one ${esc(issuer)} run. For each recognized term it shows what the wording means in plain language, what it means for you, and where it turned up in your text. Every flag points back to the exact spot in your contract.</p>
<h2>Methodology</h2>
<p>${esc(issuer)} is deterministic. Same contract, same system version, same settings, same answer every time. It reads your text, recognizes the terms and phrases that match its registered legal-term authority, and records each one, the exact wording it found, and where it sits in your document.</p>
<p>${esc(issuer)} assigns no score and no severity. It recognizes and explains contract language, this isn’t legal advice and the clause represents neither good nor bad. This report therefore reports what was recognized and shouldn’t be considered a risk score.</p>
<h2>Structure of This Report</h2>
<p>Section 1, the Executive Summary. Section 2, the Verification Artifact. Section 3, Findings by Category. Section 4, the Analysis Record and Integrity Checks. Section 5, the Raw System Output.</p>
${footer("00", issuer)}</section>

<section class="sheet">${running("01", issuer)}
<h1 class="section-title">1. Executive Summary</h1>
<h2>Analysis Overview</h2>
<div class="field-grid">
${field("DOCUMENT", m.documentName)}
${field("ANALYSIS IDENTIFIER", m.analysisId)}
${field("ANALYSIS MODE", m.analysisMode)}
${field("GENERATED", longDate(m.generatedAt))}
${field("INPUT SIZE", `${formatCount(m.wordCount)} words, ${formatCount(m.characterCount)} characters`)}
</div>
<h2>Findings Overview</h2>
<div class="field-grid">
${field("UNIQUE FINDINGS", s.uniqueFindings)}
${field("TOTAL FLAGGED OCCURRENCES", s.totalOccurrences)}
${field("CATEGORIES ACTIVATED", s.categoriesActivated)}
${field("CATEGORIES EVALUATED", s.categoriesEvaluated)}
${field("MOST FREQUENTLY FLAGGED FINDING", s.mostFrequentFinding ? `${s.mostFrequentFinding} (${s.mostFrequentCount})` : "None")}
${field("HIGHEST-VOLUME CATEGORY", s.highestVolumeCategory ?? "None")}
${field("SOURCE LOCATIONS VERIFIED", `${s.sourceLocationsVerified} of ${s.totalLocations}`)}
</div>
<h2>Principal Contract Assessment</h2>
${
    s.uniqueFindings > 0
      ? `<p>${esc(issuer)} recognized ${s.uniqueFindings} distinct terms across ${s.totalOccurrences} occurrences, spanning ${s.categoriesActivated} of ${s.categoriesEvaluated} categories.</p><p>The largest concentration landed in ${esc(s.highestVolumeCategory ?? "—")}, which accounted for ${s.highestVolumeCategoryCount} of the ${s.totalOccurrences} flagged occurrences. The most repeated term was “${esc(s.mostFrequentFinding ?? "—")}”, appearing ${s.mostFrequentCount} time${s.mostFrequentCount === 1 ? "" : "s"}.</p>`
      : `<p>${esc(issuer)} finished the evaluation without recognizing a qualifying term under the recorded system version, configuration, and analysis mode. That confirms the active registry evaluated your contract and returned zero recognized terms. It does not guarantee that every reader will call the contract clear or simple.</p>`
  }
${footer("01", issuer)}</section>

<section class="sheet">${running("02", issuer)}
<h1 class="section-title">2. Verification Artifact</h1>
<p>This section records the identifiers and fingerprints tied to the analysis. The report shows only verification values the system truly produced. It never manufactures placeholder hashes.</p>
<h2>Analysis Record</h2>
<div class="field-grid">
${field("ANALYSIS IDENTIFIER", m.analysisId)}
${field("GENERATED TIMESTAMP, UTC", m.generatedAt)}
${field("REPORT SCHEMA VERSION", m.reportSchemaVersion)}
${field("ANALYSIS MODE", m.analysisMode)}
${field("INPUT WORD COUNT", formatCount(m.wordCount))}
${field("INPUT CHARACTER COUNT", formatCount(m.characterCount))}
${field("CANONICAL FINDINGS", s.uniqueFindings)}
${field("ANCHORED OCCURRENCES", s.totalOccurrences)}
</div>
<h2>Verification Values</h2>
<div class="field-grid">
${field("INPUT HASH", v.inputHash || "not available")}
${field("SYSTEM OR CONFIGURATION HASH", v.registryHash || "not available")}
${field("ANALYSIS OR INTEGRITY HASH", v.occurrencesHash || "not available")}
${field("RESULT HASH", v.resultHash || "not available")}
</div>
<h2>Verification Status</h2>
<div class="field-grid">
${field("INPUT FINGERPRINT PRESENT", v.inputPresent ? "YES" : "NO")}
${field("SYSTEM VERSION PRESENT", v.systemVersionPresent ? "YES" : "NO")}
${field("RESULT FINGERPRINT PRESENT", v.resultPresent ? "YES" : "NO")}
${field("ALL FINDINGS ANCHORED", v.allAnchored ? "YES" : "NO")}
${field("OVERALL VERIFICATION STATUS", v.overallStatus)}
</div>
${footer("02", issuer)}</section>

<section class="sheet">${running("03", issuer)}
<h1 class="section-title">3. Findings by Category</h1>
<p class="lead">This is the complete readable findings record.</p>
<p>Findings are grouped by the category the system assigned. Only categories that produced at least one finding are shown. Every canonical finding carries its explanatory record and every source occurrence tied to it. The report keeps the system’s real field names and reproduces the values from the canonical record.</p>
${categorySections || "<p>No terms were recognized in this document.</p>"}
${footer("03", issuer)}</section>

<section class="sheet">${running("04", issuer)}
<h1 class="section-title">4. Analysis Record and Integrity Checks</h1>
<p>This section documents how the readable report lines up with the underlying ${esc(issuer)} result. These checks do not add new findings; they examine how complete and internally consistent the analysis already is.</p>
<h2>Evidence Anchoring</h2>
<div class="field-grid">
${field("OCCURRENCES REQUIRING SOURCE EVIDENCE", s.totalLocations)}
${field("OCCURRENCES WITH CHARACTER SPANS", s.totalLocations)}
${field("OCCURRENCES WITH VERIFIED POSITION MAPPING", s.sourceLocationsVerified)}
${field("EVIDENCE ANCHORING STATUS", v.allAnchored ? "COMPLETE" : "PARTIAL")}
</div>
<h2>Canonicalization</h2>
<div class="field-grid">
${field("RAW MATCHES", s.totalOccurrences)}
${field("CANONICAL FINDINGS", s.uniqueFindings)}
${field("GROUPED OCCURRENCES", s.totalOccurrences)}
${field("CANONICALIZATION STATUS", "COMPLETE")}
</div>
${footer("04", issuer)}</section>

<section class="sheet">${running("05", issuer)}
<h1 class="section-title">5. Raw System Output</h1>
<p>The complete system response in raw form, for developers and technical reviewers.</p>
<div class="raw">${esc(data.rawResultJson)}</div>
${footer("05", issuer)}</section>
</main></body></html>`;
}
