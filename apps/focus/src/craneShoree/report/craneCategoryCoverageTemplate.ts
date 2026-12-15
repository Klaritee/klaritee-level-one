import { escapeHtml as esc, longDate } from "../../shared/report/text";
import { CONTRACT_TERM_CATEGORY_METADATA } from "../terms/categories";
import type { CraneReportData } from "./craneReportTypes";

function shadeClass(count: number, maxCount: number): string {
  if (count === 0) return "absent";
  if (maxCount === 0) return "s1";
  if (count > Math.floor((maxCount * 2) / 3)) return "s3";
  if (count > Math.floor(maxCount / 3)) return "s2";
  return "s1";
}

export function craneCategoryCoverageTemplate(data: CraneReportData, issuer: string): string {
  const activatedMap = new Map(
    data.categories.map((c) => [c.categoryId, c.uniqueFindings]),
  );

  const maxCount = data.categories.reduce(
    (max, c) => (c.uniqueFindings > max ? c.uniqueFindings : max),
    0,
  );

  const activated = data.summary.categoriesActivated;
  const total = data.summary.categoriesEvaluated;
  const date = longDate(data.metadata.generatedAt);
  const fingerprint = esc(data.metadata.analysisId);

  const cells = CONTRACT_TERM_CATEGORY_METADATA.map((meta) => {
    const count = activatedMap.get(meta.id) ?? 0;
    const shade = shadeClass(count, maxCount);
    const inner =
      shade === "absent"
        ? `<span class="cname">${esc(meta.label)}</span>`
        : `<span class="cname">${esc(meta.label)}</span><span class="cnum">${count}</span>`;
    return `<div class="cell ${shade}">${inner}</div>`;
  }).join("");

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Category Coverage</title><style>
:root{--canvas:#e4ddcc;--paper:#f4f0e6;--paper-2:#efe9db;--ink:#23211b;--ink-soft:#5e594d;--ink-faint:#8b8475;--rule:#dcd4c2;--rule-strong:#c9bfa8;--accent:#0b1430;
--s1:#dce6f2;--s2:#8ea9c9;--s3:#0b1430;--absent:#efe9db}
*{box-sizing:border-box}html,body{margin:0}
body{background:var(--canvas);color:var(--ink);font-family:Helvetica,"Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;padding:30px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:816px;height:1056px;margin:auto;background:var(--paper);box-shadow:0 0 0 1px var(--rule),0 24px 48px -18px rgba(60,50,25,.28);padding:52px 60px 40px;display:flex;flex-direction:column;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.head{display:flex;justify-content:space-between;align-items:baseline;padding-bottom:13px;border-bottom:1px solid var(--ink)}
.brand{font-size:15px;font-weight:600;letter-spacing:.14em;color:var(--ink)}
.eng{font-size:11px;color:var(--ink-faint)}
.title{margin:26px 0 0;font-size:44px;line-height:1;letter-spacing:-.02em;font-weight:600;color:var(--ink)}
.sub{margin:15px 0 0;color:var(--ink-soft);font-size:15px;line-height:1.5}
.lead{margin:20px 0 0;font-size:18px;line-height:1.5;color:var(--ink);max-width:66ch}
.lead b{font-weight:600}
.sec{margin:22px 0 14px;position:relative;padding-top:14px;border-top:1px solid var(--rule);color:var(--accent);font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase}
.sec:before{content:"";position:absolute;top:-1px;left:0;width:34px;height:2px;background:var(--accent)}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.cell{position:relative;min-height:76px;padding:11px 13px;display:flex;flex-direction:column;justify-content:space-between;border:1px solid var(--rule)}
.cell .cname{font-size:12px;font-weight:600;line-height:1.3}
.cell .cnum{align-self:flex-end;font-size:20px;font-weight:600;letter-spacing:-.02em;font-variant-numeric:lining-nums}
.cell.s1{background:var(--s1);color:var(--ink)}
.cell.s2{background:var(--s2);color:#0b1430}
.cell.s3{background:var(--s3);color:#f4f0e6;border-color:var(--s3)}
.cell.absent{background:var(--absent);border-style:dashed;border-color:var(--rule-strong)}
.cell.absent .cname{color:var(--ink-faint)}
.cell.absent:after{content:"not present";position:absolute;bottom:11px;right:13px;font-size:9px;letter-spacing:.04em;color:var(--ink-faint);text-transform:uppercase}
.legend{display:flex;align-items:center;gap:22px;margin-top:18px;padding-top:13px;border-top:1px solid var(--rule);font-size:10px;color:var(--ink-faint);letter-spacing:.04em;text-transform:uppercase}
.legend .scale{display:flex;align-items:center;gap:0}
.legend .sw{width:26px;height:12px;border:1px solid var(--rule)}
.legend .sw.absent{border-style:dashed}
.legend .sw.s1{background:var(--s1)}
.legend .sw.s2{background:var(--s2)}
.legend .sw.s3{background:var(--s3);border-color:var(--s3)}
.legend .sw.absent{background:var(--absent)}
.legend .lab{margin:0 10px}
.foot{margin-top:auto;padding-top:13px;border-top:1px solid var(--rule);display:flex;justify-content:space-between;align-items:baseline;color:var(--ink-faint);font-size:9px;letter-spacing:.04em;text-transform:uppercase}
.foot .hash{font-family:ui-monospace,Menlo,monospace;text-transform:none}
@page{size:Letter;margin:0}@media print{body{background:#fff;padding:0}.page{margin:0;box-shadow:none}}
</style></head><body><main class="page">
<div class="head"><span class="brand">${esc(issuer)}</span><span class="eng">Contracts Analysis Engine · ${fingerprint}</span></div>
<h1 class="title">Category Coverage</h1>
<p class="sub">${esc(data.metadata.documentName)}</p>
<p class="lead">This agreement touches <b>${activated}</b> of the ${total} categories the engine evaluates.</p>
<p class="sec">All categories, by recognized terms</p>
<div class="grid">${cells}</div>
<div class="legend"><span>Fewer terms</span>
<div class="scale"><span class="sw s1"></span><span class="sw s2"></span><span class="sw s3"></span></div>
<span>More terms</span><span class="lab"></span><span class="sw absent"></span><span>Not present</span></div>
<div class="foot"><span>Issued ${esc(date)} · ${esc(data.metadata.documentName)}</span><span class="hash">SHA-256 · ${esc(data.metadata.analysisId)}</span></div>
</main></body></html>`;
}
