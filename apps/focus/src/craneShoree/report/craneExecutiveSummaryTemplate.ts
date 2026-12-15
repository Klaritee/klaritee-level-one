import { escapeHtml as esc, longDate } from "../../shared/report/text";
import type { CraneReportData } from "./craneReportTypes";

const TICK_MARKS = Array.from(
  { length: 36 },
  (_, i) =>
    `<line x1="120" y1="12" x2="120" y2="18" transform="rotate(${i * 10} 120 120)"/>`,
).join("");

const SEAL_SVG = `<svg viewBox="0 0 240 240" class="sealsvg" aria-hidden="true">
<defs><path id="tp" d="M40,120 A80,80 0 0 1 200,120"/><path id="tb" d="M40,120 A80,80 0 0 0 200,120"/></defs>
<circle cx="120" cy="120" r="112" fill="none" stroke="#0b1430" stroke-width="1"/>
<circle cx="120" cy="120" r="106" fill="none" stroke="#0b1430" stroke-width="1.6"/>
<g stroke="#0b1430" stroke-width="0.8">${TICK_MARKS}</g>
<circle cx="120" cy="120" r="70" fill="none" stroke="#0b1430" stroke-width="1"/>
<text font-family='Helvetica,"Helvetica Neue",Arial,sans-serif' font-size="11" letter-spacing="4" fill="#0b1430"><textPath href="#tp" startOffset="50%" text-anchor="middle">DETERMINISTIC PROOF</textPath></text>
<text font-family='Helvetica,"Helvetica Neue",Arial,sans-serif' font-size="10" letter-spacing="3.5" fill="#0b1430"><textPath href="#tb" startOffset="50%" text-anchor="middle">SEALED AND VERIFIABLE</textPath></text>
<path d="M100,120 l14,15 l26,-32" fill="none" stroke="#0b1430" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export function craneExecutiveSummaryTemplate(data: CraneReportData, issuer: string): string {
  const sorted = [...data.categories].sort((a, b) => b.uniqueFindings - a.uniqueFindings);
  const top7 = sorted.slice(0, 7);
  const maxCount = top7[0]?.uniqueFindings ?? 1;
  const top3 = sorted.slice(0, 3).map((c) => c.name);

  const date = longDate(data.metadata.generatedAt);
  const fingerprint = esc(data.metadata.analysisId);
  const sealState = data.verification.overallStatus === "VERIFIED" ? "SEALED" : esc(data.verification.overallStatus);
  const offsetsVerified = `${data.summary.sourceLocationsVerified}/${data.summary.totalLocations}`;
  const totalCategories = data.summary.categoriesEvaluated;

  const nameList =
    top3.length >= 3
      ? `<b>${esc(top3[0]!)}</b>, <b>${esc(top3[1]!)}</b>, and <b>${esc(top3[2]!)}</b>`
      : top3.map((n) => `<b>${esc(n)}</b>`).join(", ");

  const barRows = top7
    .map((cat, i) => {
      const rank = String(i + 1).padStart(2, "0");
      const pct = maxCount > 0 ? Math.round((cat.uniqueFindings / maxCount) * 100) : 0;
      return `<div class="row"><div class="lab"><span class="rk">${rank}</span>${esc(cat.name)}</div><div class="track"><div class="fill" style="width:${pct}%"></div></div><div class="cnt">${cat.uniqueFindings}</div></div>`;
    })
    .join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Executive Summary</title><style>
:root{--canvas:#e4ddcc;--paper:#f4f0e6;--paper-2:#efe9db;--ink:#23211b;--ink-soft:#5e594d;--ink-faint:#8b8475;--rule:#dcd4c2;--rule-strong:#c9bfa8;--accent:#0b1430;--accent-tint:rgba(11,20,48,.07)}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--canvas);color:var(--ink);font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;padding:30px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:816px;height:1056px;margin:auto;background:var(--paper);box-shadow:0 0 0 1px var(--rule),0 24px 48px -18px rgba(60,50,25,.28);padding:52px 60px 38px;display:flex;flex-direction:column;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.head{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:13px;border-bottom:1px solid var(--ink)}
.brand{font-size:15px;font-weight:600;letter-spacing:.14em;color:var(--ink)}
.eng{font-size:11px;color:var(--ink-faint)}
.title{margin:26px 0 0;font-size:44px;line-height:1;letter-spacing:-.02em;font-weight:600;color:var(--ink)}
.sub{margin:15px 0 0;color:var(--ink-soft);font-size:15px;line-height:1.5}
.lead{margin:22px 0 0;font-size:19px;line-height:1.5;color:var(--ink);max-width:64ch}
.lead b{font-weight:600}
.sec{margin:26px 0 14px;position:relative;padding-top:14px;border-top:1px solid var(--rule);color:var(--accent);font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}
.sec:before{content:"";position:absolute;top:-1px;left:0;width:34px;height:2px;background:var(--accent)}
.sec .note{float:right;color:var(--ink-faint);font-size:9px;font-weight:500;letter-spacing:.04em;text-transform:none}
.row{display:grid;grid-template-columns:290px 1fr 44px;align-items:center;gap:16px;padding:9px 0}
.lab{font-size:14px;font-weight:600;color:var(--ink)}
.lab .rk{color:var(--accent);font:600 11px/1 ui-monospace,Menlo,monospace;margin-right:11px}
.track{height:9px;background:var(--paper-2);box-shadow:inset 0 0 0 1px var(--rule)}
.fill{height:100%;background:var(--accent)}
.cnt{text-align:right;font-size:15px;font-weight:600;color:var(--ink);font-variant-numeric:lining-nums}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid var(--rule-strong);border-bottom:1px solid var(--rule);margin-top:24px}
.tile{padding:15px 4px;border-right:1px solid var(--rule)}.tile:last-child{border-right:0}
.tile strong{display:block;font-size:27px;font-weight:600;letter-spacing:-.02em;color:var(--ink);font-variant-numeric:lining-nums}
.tile.v strong{color:var(--accent)}
.tile span{display:block;margin-top:5px;font-size:9px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-faint)}
.proof{margin-top:30px;display:flex;align-items:center;gap:26px;padding:22px 24px;background:var(--accent-tint);border:1px solid var(--rule)}
.sealsvg{width:104px;height:104px;flex:0 0 auto}
.proof .txt strong{display:block;font-size:16px;font-weight:600;color:var(--ink)}
.proof .txt p{margin:7px 0 0;color:var(--ink-soft);font-size:13px;line-height:1.55;max-width:58ch}
.proof .txt .hash{margin-top:9px;font:10px/1.4 ui-monospace,Menlo,monospace;color:var(--ink-faint);overflow-wrap:anywhere}
.foot{margin-top:auto;padding-top:12px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:baseline;color:var(--ink-faint);font-size:9px;letter-spacing:.04em;text-transform:uppercase}
@page{size:Letter;margin:0}@media print{body{background:#fff;padding:0}.page{margin:0;box-shadow:none}}
</style></head><body><main class="page">
<div class="head"><span class="brand">${esc(issuer)}</span><span class="eng">Contracts Analysis Engine · ${fingerprint}</span></div>
<h1 class="title">Executive Summary</h1>
<p class="sub">${esc(data.metadata.documentName)}</p>
<p class="lead">The agreement's language concentrates most in ${nameList}. These three categories account for the largest share of what the engine recognized, and every recognized term is tied to its exact place in the text.</p>
<p class="sec">Where the language concentrates<span class="note">top 7 of ${totalCategories} categories, by recognized terms</span></p>
${barRows}
<div class="tiles">
<div class="tile"><strong>${data.summary.uniqueFindings}</strong><span>Recognized terms</span></div>
<div class="tile"><strong>${totalCategories}</strong><span>Categories</span></div>
<div class="tile v"><strong>${esc(offsetsVerified)}</strong><span>Offsets verified</span></div>
<div class="tile v"><strong>${sealState}</strong><span>Deterministic proof</span></div>
</div>
<div class="proof">${SEAL_SVG}
<div class="txt"><strong>Independently verifiable</strong>
<p>Every figure on this page is derived, not estimated. The same contract produces the same result, and anyone can confirm this record against the sealed proof below.</p>
<div class="hash">SHA-256 · ${esc(data.verification.resultHash)}</div></div></div>
<div class="foot"><span>Issued ${esc(date)} · ${esc(data.metadata.documentName)}</span><span>${esc(issuer)}</span></div>
</main></body></html>`;
}
