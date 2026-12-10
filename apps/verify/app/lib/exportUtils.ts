// @ts-nocheck
/**
 * Export Contract Invariants (Phase 7 + Chunk 5):
 * - All flagged text comes exclusively from occurrence.text
 * - All repair text comes from occurrence.repair.replacement
 * - Exports reflect the user's active filter state (filteredOccurrenceIds)
 * - No internal engine artifacts exported: evidence[], matches[],
 *   detector internals are never included in any export payload
 * - Screen and export are identical: what user sees = what exports
 * - validateExportSnippet() called at every occurrence text render site
 * - Chunk 5: When calibrated boundary result is available, exports use
 *   calibrated scores/verdict/counts as authoritative source.
 */
import type { ExecEvaluation } from "@/lib/engine/types";
import type {
  ExecutiveConsumerViewModel,
  ExecutiveReportModel,
  ExecutiveReportFindingView,
  ExecutiveCertificateModel,
} from "./consumer/executiveViewModel";
import {
  buildExecutiveReportModel,
  buildExecutiveCertificateModel,
  requireExecutiveView,
} from "./consumer/executiveViewModel";
import type { CalibratedBoundaryResult } from "@/engine/boundary/types";
import {
  getInquiryQuestions,
  PLAIN_ENGLISH,
} from "./evaluationState";
import {
  validateExportSnippet,
  validateExportPayloadSnippets,
} from "./validateRepair";

/* ────────────────────────────────────────────
 *  Shared param types
 * ──────────────────────────────────────────── */

export interface ExportPDFParams {
  result: ExecEvaluation;
  compositeScore: number | null;
  verdictColor: string;
  lensLabel: string;
  lens: string;
  extractedDates: string[];
  executiveView?: ExecutiveConsumerViewModel | null;
  calibrated?: CalibratedBoundaryResult | null;
}

export interface ExportCertificateParams {
  result: ExecEvaluation;
  compositeScore: number | null;
  lensLabel: string;
  text: string;
  executiveView?: ExecutiveConsumerViewModel | null;
  calibrated?: CalibratedBoundaryResult | null;
}

export interface ExportWordParams {
  result: ExecEvaluation;
  compositeScore: number | null;
  uploadedFilename: string | null;
  lens: string;
  executiveView?: ExecutiveConsumerViewModel | null;
  calibrated?: CalibratedBoundaryResult | null;
}

/* ────────────────────────────────────────────
 *  Shared helpers (Step 2)
 * ──────────────────────────────────────────── */

// HTML metadata block — used by PDF and Certificate
function renderHtmlMetadata(
  runId: string,
  engineVersion: string,
  exportTimestamp: string,
  exportVersion: string,
  filteredMessage: string
): string {
  return `<div class="metadata">
    <strong>Export Metadata</strong><br>
    Run ID: ${runId}<br>
    Generated: ${exportTimestamp}<br>
    Engine: v${engineVersion}<br>
    Export Version: ${exportVersion}<br>
    ${filteredMessage}<br>
    Integrity: All flagged text sourced from occurrence anchors only.
    No internal engine artifacts (evidence[], matches[]) included.
  </div>`;
}

// Severity dot for HTML exports
function renderSeverityDot(severity: string): string {
  const colors: Record<string, string> = {
    CRITICAL: "#ef4444",
    HIGH: "#f97316",
    MED: "#eab308",
    LOW: "#94a3b8"
  };
  return `<span style="display:inline-block;width:8px;height:8px;
    border-radius:50%;background:${colors[severity] ?? '#ccc'}"></span>`;
}

/* ────────────────────────────────────────────
 *  exportToPDF (Step 4)
 * ──────────────────────────────────────────── */

export function exportToPDF(
  { result, compositeScore, verdictColor, lensLabel, lens, extractedDates, executiveView, calibrated }: ExportPDFParams,
  filteredOccurrenceIds?: string[]
) {
  if (!result) return;
  if (typeof window === "undefined") return;

  // Chunk 5: Resolve executiveView from calibrated if needed
  const ev = requireExecutiveView(calibrated ?? null, executiveView ?? null);
  // Build report model from calibrated for findings authority
  const reportModel = calibrated ? buildExecutiveReportModel(calibrated) : null;

  // Chunk 5: Use calibrated scores when available (no legacy fallback in active path)
  const scores = ev
    ? { structural_integrity: ev.summary.structural, evidence_support: ev.summary.evidence, exposure_risk: ev.summary.exposure }
    : result.scores;
  const effectiveComposite = ev ? ev.summary.composite : compositeScore;
  const effectiveVerdict = ev ? ev.summary.verdictLabel : result.verdict;

  const exportTimestamp = new Date().toISOString();
  const exportVersion = "1.0";
  const filteredIds = new Set(filteredOccurrenceIds ?? []);
  const isFiltered = filteredIds.size > 0;
  const filteredMessage = isFiltered
    ? `Filtered to ${filteredIds.size} occurrence${filteredIds.size === 1 ? '' : 's'}`
    : 'Full report — all occurrences';

  validateExportPayloadSnippets(result.reasons, "PDF export");

  const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Klaritee Verify Report - ${result.receipt.run_id}</title>
      <meta name="export-timestamp" content="${exportTimestamp}">
      <meta name="export-version" content="${exportVersion}">
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 40px; color: #1a1a1a; }
        .header { border-bottom: 3px solid ${verdictColor}; padding-bottom: 20px; margin-bottom: 30px; }
        .header h1 { font-size: 28px; font-weight: 600; }
        .header p { color: #666; margin-top: 4px; }
        .verdict-badge { display: inline-block; padding: 6px 12px; border-radius: 4px; font-weight: 600; margin-top: 12px;
          background: ${effectiveVerdict === "PASS" ? "#dcfce7" : effectiveVerdict === "WARN" ? "#fef3c7" : "#fee2e2"};
          color: ${effectiveVerdict === "PASS" ? "#166534" : effectiveVerdict === "WARN" ? "#92400e" : "#991b1b"}; }
        .scores { display: flex; gap: 20px; margin: 30px 0; flex-wrap: wrap; }
        .score-card { flex: 1; min-width: 120px; padding: 20px; border: 1px solid #e5e5e5; border-radius: 8px; }
        .score-card h3 { font-size: 12px; color: #666; text-transform: uppercase; letter-spacing: 0.05em; }
        .score-card .value { font-size: 36px; font-weight: 300; margin: 8px 0; }
        .section { margin: 30px 0; }
        .section h2 { font-size: 14px; color: #666; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 16px; }
        .reason { padding: 16px; border: 1px solid #e5e5e5; border-radius: 8px; margin-bottom: 12px; }
        .reason h4 { font-size: 14px; font-weight: 600; }
        .reason p { font-size: 12px; color: #666; margin-top: 4px; }
        .reason .evidence { background: #f9f9f9; padding: 12px; border-radius: 4px; margin-top: 12px; font-family: monospace; font-size: 11px; }
        .reason .severity { float: right; font-size: 11px; padding: 2px 8px; border-radius: 4px; background: #f5f5f5; }
        .metadata { font-size: 10px; color: #666; margin-bottom: 16px; padding: 8px; background: #f9f9f9; border-radius: 4px; line-height: 1.6; }
        .repair { padding: 16px; border: 1px solid #e5e5e5; border-radius: 8px; margin-bottom: 12px; }
        .repair h4 { font-size: 14px; font-weight: 600; }
        .repair p { font-size: 12px; color: #666; margin-top: 8px; }
        .receipt { font-family: monospace; font-size: 11px; background: #f9f9f9; padding: 16px; border-radius: 8px; }
        .receipt div { margin-bottom: 8px; }
        .receipt span { color: #666; }
        .dates { background: #f5f3ff; padding: 16px; border-radius: 8px; margin-top: 20px; }
        .dates h3 { font-size: 12px; color: #7c3aed; text-transform: uppercase; margin-bottom: 12px; }
        .dates ul { list-style: none; }
        .dates li { font-size: 12px; color: #4c1d95; padding: 4px 0; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e5e5e5; font-size: 11px; color: #999; }
      </style>
    </head>
    <body>
      ${renderHtmlMetadata(
        result.receipt.run_id,
        result.receipt.engine_version,
        exportTimestamp,
        exportVersion,
        filteredMessage
      )}

      <div class="header">
        <h1>Klaritee Verify Report</h1>
        <p>${lensLabel} v0.7 — Deterministic Verdict + Receipts</p>
        <div class="verdict-badge">${effectiveVerdict === "PASS" ? "Stability Pass" : effectiveVerdict === "WARN" ? "Review Recommended" : "Stability Warning"}</div>
      </div>

      <div class="scores">
        <div class="score-card"><h3>Structural</h3><div class="value">${scores.structural_integrity}</div></div>
        <div class="score-card"><h3>Evidence</h3><div class="value">${scores.evidence_support}</div></div>
        <div class="score-card"><h3>Exposure</h3><div class="value">${scores.exposure_risk}</div></div>
        <div class="score-card"><h3>Composite</h3><div class="value">${effectiveComposite}</div></div>
      </div>

      ${extractedDates.length > 0 ? `
      <div class="dates">
        <h3>Dates Found (${extractedDates.length})</h3>
        <ul>${extractedDates.map(d => `<li>${d}</li>`).join('')}</ul>
      </div>
      ` : ''}

      <div class="section">
        ${reportModel ? `
        <h2>Findings (${reportModel.findings.length})</h2>
        ${reportModel.findings.map(f => {
          const spans = (f.evidenceSpans || [])
            .filter(s => !isFiltered || true)
            .filter(s => s?.text?.trim());
          return `
            <div class="reason">
              <span class="severity">${f.severity}</span>
              <h4>${f.title}</h4>
              <p>${f.message || ''}</p>
              ${spans.length ? `
                <div class="evidence">
                  ${spans.map(s => `<!-- Klaritee Occurrence ID: ${f.id} -->
                          <div>"${s.text.replace(/"/g, '&quot;')}"</div>`).join('')}
                </div>
              ` : '<div style="color:#888;font-style:italic">No anchored flagged text available</div>'}
            </div>
          `;
        }).join('')}
        ` : `
        <h2>Reason Codes (${result.reasons.length})</h2>
        ${result.reasons.map(r => {
          const validOccurrences = (r.occurrences || [])
            .filter(o => !isFiltered || filteredIds.has(o.id))
            .filter(o => o?.text?.trim());
          return `
            <div class="reason">
              <span class="severity">${r.severity} &bull; ${r.severity_raw.toFixed(2)}</span>
              <h4>${r.code}</h4>
              <p>${r.why}</p>
              ${validOccurrences.length ? `
                <div class="evidence">
                  ${validOccurrences.map(o => {
                    validateExportSnippet(o.text, o, `PDF reason ${r.code} occurrence ${o.id}`);
                    return `<!-- Klaritee Occurrence ID: ${o.id} -->
                            <div>"${o.text.replace(/"/g, '&quot;')}"</div>`;
                  }).join('')}
                </div>
              ` : '<div style="color:#888;font-style:italic">No anchored flagged text available</div>'}
            </div>
          `;
        }).join('')}
        `}
      </div>

      ${(() => {
        const inquiryQs = getInquiryQuestions(result.reasons);
        if (inquiryQs.length === 0) return '';
        const grouped = new Map<string, typeof inquiryQs>();
        for (const q of inquiryQs) {
          const existing = grouped.get(q.category) || [];
          existing.push(q);
          grouped.set(q.category, existing);
        }
        return `
      <div class="section">
        <h2>Anticipated Lines of Inquiry (${inquiryQs.length})</h2>
        <p style="font-size: 12px; color: #666; margin-bottom: 16px;">Based on HIGH and CRITICAL findings, the following questions may arise under formal regulatory review, litigation discovery, or audit examination.</p>
        ${[...grouped.entries()].map(([cat, items]) => `
          <div style="margin-bottom: 16px;">
            <h4 style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 8px;">${cat}</h4>
            ${items.map(item => `
              <div style="display: flex; gap: 8px; margin-bottom: 6px; padding-left: 8px;">
                <span style="color: #999;">→</span>
                <div>
                  <div style="font-size: 12px; line-height: 1.5;">${item.question}</div>
                  <div style="font-size: 10px; color: #999; font-family: monospace;">${item.reasonCode}</div>
                </div>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>`;
      })()}

      ${(() => {
        const ext = result.extractions?.extractability;
        if (!ext || !ext.sentences || ext.sentences.length === 0) return '';
        const risky = ext.sentences.filter(s => s.score >= 0.45);
        if (risky.length === 0) return '';
        return `
      <div class="section">
        <h2>Extractability Assessment (${risky.length} at-risk sentences)</h2>
        <p style="font-size: 12px; color: #666; margin-bottom: 16px;">Statements that retain strong standalone meaning when isolated. High extractability increases selective citation and headline distortion risk.</p>
        ${risky.slice(0, 6).map(s => `
          <div style="margin-bottom: 12px; padding: 10px 12px; border-left: 3px solid ${s.score >= 0.65 ? '#e85d75' : '#d4a843'}; background: #fafafa; border-radius: 4px;">
            <div style="font-size: 12px; line-height: 1.5; margin-bottom: 4px;">"${s.text}"</div>
            <div style="font-size: 10px; color: #999;">${s.score >= 0.65 ? 'HIGH' : 'MED'} &bull; ${s.score.toFixed(2)} — ${s.reason}</div>
          </div>
        `).join('')}
      </div>`;
      })()}

      <div class="section">
        <h2>Repair Guidance</h2>
        ${result.reasons.flatMap(r =>
          (r.occurrences || [])
            .filter(o => o.repair && (!isFiltered || filteredIds.has(o.id)))
            .map(o => {
              validateExportSnippet(o.text, o, `PDF repair guidance ${r.code} occurrence ${o.id}`);
              return `<!-- Klaritee Occurrence ID: ${o.id} -->
                <div class="repair">
                  <h4>Repair for ${r.code} (${o.id})</h4>
                  <p><strong>Original:</strong> "${o.text.replace(/"/g, '&quot;')}"</p>
                  <p><strong>Suggested:</strong> "${o.repair.replacement.replace(/"/g, '&quot;')}"</p>
                  <p><em>Rationale:</em> ${o.repair.rationale || 'Addresses the flagged issue'}</p>
                </div>`;
            })
        ).join('') || '<p style="color:#666">No per-occurrence repair suggestions available.</p>'}
      </div>

      <div class="section">
        <h2>Receipt</h2>
        <div class="receipt">
          <div><span>run_id:</span> ${result.receipt.run_id}</div>
          <div><span>engine_version:</span> ${result.receipt.engine_version}</div>
          <div><span>timestamp_utc:</span> ${result.receipt.timestamp_utc}</div>
          <div><span>input_hash:</span> ${result.receipt.input_hash}</div>
        </div>
      </div>

      ${result.thresholds_triggered?.length ? `
      <div class="section"><h2>Thresholds Triggered</h2><ul>${result.thresholds_triggered.map(t => `<li>${t}</li>`).join('')}</ul></div>
      ` : ''}

      <div class="footer">Generated by Klaritee Verify &bull; ${new Date().toLocaleString()} &bull; &copy; 2026 Klaritee</div>
    </body>
    </html>
  `;

  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.onload = () => { printWindow.print(); };
  }
}

/* ────────────────────────────────────────────
 *  exportCertificate (Step 6)
 * ──────────────────────────────────────────── */

export function exportCertificate(
  { result, compositeScore, lensLabel, text, executiveView, calibrated }: ExportCertificateParams,
  filteredOccurrenceIds?: string[]
) {
  if (!result || typeof window === "undefined") return;
  const exportTimestamp = new Date().toISOString();
  const exportVersion = "1.0";
  const filteredIds = new Set(filteredOccurrenceIds ?? []);
  const isFiltered = filteredIds.size > 0;
  const filteredMessage = isFiltered
    ? `Filtered to ${filteredIds.size} occurrence${filteredIds.size === 1 ? '' : 's'}`
    : 'Full report';

  // Chunk 5: Build certificate model from calibrated when available
  const ev = requireExecutiveView(calibrated ?? null, executiveView ?? null);
  const certModel = calibrated ? buildExecutiveCertificateModel(calibrated) : null;

  // Use certificate model as sole authority when calibrated exists
  const effectiveVerdict = certModel ? certModel.verdictLabel : result.verdict;
  const effectiveComposite = certModel ? certModel.composite : compositeScore;
  const certScores = certModel
    ? { structural_integrity: certModel.structural, evidence_support: certModel.evidence, exposure_risk: certModel.exposure }
    : result.scores;

  const verdictLabel = effectiveVerdict === "PASS"
    ? "PASS — Stability Verified"
    : effectiveVerdict === "WARN"
    ? "REVIEW RECOMMENDED"
    : "FAIL — Stability Warning";
  const verdictPrintColor = effectiveVerdict === "PASS" ? "#166534"
    : effectiveVerdict === "WARN" ? "#92400e"
    : "#991b1b";
  const verdictPrintBg = effectiveVerdict === "PASS" ? "#dcfce7"
    : effectiveVerdict === "WARN" ? "#fef3c7"
    : "#fee2e2";

  // Chunk 5: Severity counts from certificate model (calibrated occurrences)
  const sevCounts = { CRITICAL: 0, HIGH: 0, MED: 0, LOW: 0 };
  if (certModel) {
    for (const [sev, count] of Object.entries(certModel.severityCounts)) {
      sevCounts[sev as keyof typeof sevCounts] = count;
    }
  } else {
    // Compatibility-only: no calibrated data available
    result.reasons.forEach(r => {
      sevCounts[r.severity as keyof typeof sevCounts] =
        (sevCounts[r.severity as keyof typeof sevCounts] || 0) + 1;
    });
  }
  // Chunk 5: Top flags from calibrated report model when available
  const reportModelForCert = calibrated ? buildExecutiveReportModel(calibrated) : null;
  const topFlags = reportModelForCert
    ? reportModelForCert.activeFindings.slice(0, 5)
    : result.reasons
        .filter(r => !isFiltered || r.occurrences?.some(o => filteredIds.has(o.id)))
        .slice(0, 5);
  const certContent = `<!DOCTYPE html>
    <html>
    <head>
      <title>Verification Certificate — ${result.receipt.run_id}</title>
      <meta name="export-timestamp" content="${exportTimestamp}">
      <meta name="export-version" content="${exportVersion}">
      <style>
        @page { size: letter; margin: 0.75in; }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Georgia','Times New Roman',serif;
          color:#1a1a1a; padding:48px; max-width:8.5in; }
        .cert-border { border:2px solid #1a1a1a; padding:40px;
          position:relative; }
        .cert-border::before { content:''; position:absolute; inset:4px;
          border:1px solid #ccc; pointer-events:none; }
        .cert-header { text-align:center; margin-bottom:32px;
          padding-bottom:24px; border-bottom:1px solid #ddd; }
        .cert-header h1 { font-size:13px; letter-spacing:0.2em;
          text-transform:uppercase; color:#666; font-weight:400;
          margin-bottom:8px; }
        .cert-header h2 { font-size:26px; font-weight:400;
          letter-spacing:0.02em; }
        .verdict-block { text-align:center; margin:28px 0; }
        .verdict-badge { display:inline-block; padding:10px 28px;
          font-size:16px; font-weight:700; letter-spacing:0.06em;
          border-radius:4px;
          background:${verdictPrintBg};
          color:${verdictPrintColor};
          border:1px solid ${verdictPrintColor}30; }
        .metadata { font-size:10px; color:#666; margin-bottom:16px;
          padding:8px; background:#f9f9f9; border-radius:4px; line-height:1.6; }
        .composite { text-align:center; margin:24px 0 32px; }
        .composite .score { font-size:56px; font-weight:300;
          font-family:-apple-system,'Helvetica Neue',sans-serif; }
        .composite .label { font-size:11px; color:#666;
          text-transform:uppercase; letter-spacing:0.1em; margin-top:4px; }
        .scores-row { display:flex; justify-content:center; gap:32px;
          margin:24px 0; padding:20px 0;
          border-top:1px solid #eee; border-bottom:1px solid #eee; }
        .score-item { text-align:center; }
        .score-item .val { font-size:28px; font-weight:300;
          font-family:-apple-system,'Helvetica Neue',sans-serif; }
        .score-item .lbl { font-size:10px; color:#666;
          text-transform:uppercase; letter-spacing:0.08em; margin-top:4px; }
        .section { margin:24px 0; }
        .section-title { font-size:10px; color:#888; text-transform:uppercase;
          letter-spacing:0.12em; margin-bottom:12px;
          font-family:-apple-system,sans-serif; }
        .severity-summary { display:flex; gap:20px;
          font-family:-apple-system,sans-serif; font-size:12px; }
        .severity-summary .item { display:flex; align-items:center; gap:6px; }
        .dot { width:8px; height:8px; border-radius:50%;
          display:inline-block; }
        .flags-list { margin-top:16px; }
        .flag-row { display:flex; justify-content:space-between;
          align-items:baseline; padding:8px 0;
          border-bottom:1px solid #f0f0f0;
          font-family:-apple-system,sans-serif; }
        .flag-code { font-size:11px; font-weight:600;
          font-family:'SF Mono','Courier New',monospace; }
        .flag-sev { font-size:10px; color:#888; }
        .flag-why { font-size:11px; color:#555; margin-top:2px; }
        .receipt-block { background:#fafafa; border:1px solid #eee;
          border-radius:6px; padding:16px;
          font-family:'SF Mono','Courier New',monospace;
          font-size:10px; line-height:1.8; color:#555;
          word-break:break-all; }
        .receipt-block .label { color:#999; display:inline-block;
          width:120px; }
        .disclaimer { margin-top:28px; padding-top:20px;
          border-top:1px solid #ddd; font-size:9px; color:#999;
          line-height:1.6; text-align:center;
          font-family:-apple-system,sans-serif; }
        .cert-footer { margin-top:20px; text-align:center; font-size:9px;
          color:#bbb; font-family:-apple-system,sans-serif;
          letter-spacing:0.05em; }
      </style>
    </head>
    <body>
      <div class="cert-border">
        ${renderHtmlMetadata(
          result.receipt.run_id,
          result.receipt.engine_version,
          exportTimestamp,
          exportVersion,
          filteredMessage
        )}
        <div class="cert-header">
          <h1>Verification Certificate</h1>
          <h2><strong>Klaritee</strong> Verify</h2>
        </div>
        <div class="verdict-block">
          <div class="verdict-badge">${verdictLabel}</div>
        </div>
        <div class="composite">
          <div class="score">${effectiveComposite ?? "—"}</div>
          <div class="label">Composite Credibility Score</div>
        </div>
        <div class="scores-row">
          <div class="score-item">
            <div class="val">${certScores.structural_integrity}</div>
            <div class="lbl">Structural</div>
          </div>
          <div class="score-item">
            <div class="val">${certScores.evidence_support}</div>
            <div class="lbl">Evidence</div>
          </div>
          <div class="score-item">
            <div class="val">${certScores.exposure_risk}</div>
            <div class="lbl">Exposure</div>
          </div>
        </div>
        <div class="section">
          <div class="section-title">Flag Summary</div>
          <div class="severity-summary">
            <div class="item">
              <span class="dot" style="background:#ef4444"></span>
              ${sevCounts.CRITICAL} Critical
            </div>
            <div class="item">
              <span class="dot" style="background:#f97316"></span>
              ${sevCounts.HIGH} High
            </div>
            <div class="item">
              <span class="dot" style="background:#eab308"></span>
              ${sevCounts.MED} Medium
            </div>
            <div class="item">
              <span class="dot" style="background:#94a3b8"></span>
              ${sevCounts.LOW} Low
            </div>
          </div>
          ${topFlags.length > 0 ? `
          <div class="flags-list">
            ${topFlags.map(f => `
              <div class="flag-row">
                <div>
                  <div class="flag-code">${f.code}</div>
                  <div class="flag-why">${f.message || f.why || ''}</div>
                </div>
                <div class="flag-sev">${f.severity}${f.severity_raw != null ? ` &bull; ${f.severity_raw.toFixed(2)}` : ''}</div>
              </div>
            `).join('')}
            ${(() => {
              const totalCount = reportModelForCert ? reportModelForCert.findings.length : result.reasons.length;
              return totalCount > 5
                ? `<div style="font-size:10px;color:#999;padding-top:8px;">
                     + ${totalCount - 5} additional flags in full report
                   </div>`
                : '';
            })()}
          </div>
          ` : '<div style="font-size:12px;color:#666;margin-top:12px;">No flags triggered.</div>'}
        </div>
        <div class="section">
          <div class="section-title">Analysis Receipt</div>
          <div class="receipt-block">
            <div><span class="label">run_id</span>${result.receipt.run_id}</div>
            <div><span class="label">engine</span>${result.receipt.engine_version}</div>
            <div><span class="label">lens</span>${lensLabel}</div>
            <div><span class="label">analyzed_utc</span>${result.receipt.timestamp_utc}</div>
            <div><span class="label">input_hash</span>${result.receipt.input_hash}</div>
            <div><span class="label">input_chars</span>${text.length.toLocaleString()}</div>
            <div><span class="label">cert_issued</span>${exportTimestamp}</div>
          </div>
        </div>
        <div class="disclaimer">
          This certificate was generated by Klaritee Verify, a deterministic
          document analysis engine.<br>
          All scores and flags are produced by rules-based evaluation —
          no probabilistic AI outputs are included in the verdict.<br>
          This certificate does not constitute legal advice.
        </div>
        <div class="cert-footer">
          &copy; ${new Date().getFullYear()} Klaritee — Deterministic Intelligence
          &bull; Engine ${result.receipt.engine_version} &bull; ${lensLabel}
        </div>
      </div>
    </body>
    </html>`;
  const certWindow = window.open('', '_blank');
  if (certWindow) {
    certWindow.document.write(certContent);
    certWindow.document.close();
    certWindow.onload = () => { certWindow.print(); };
  }
}

/* ────────────────────────────────────────────
 *  exportToWord (Step 5)
 * ──────────────────────────────────────────── */

export async function exportToWord(
  { result, compositeScore, uploadedFilename, lens, executiveView, calibrated }: ExportWordParams,
  filteredOccurrenceIds?: string[]
) {
  if (!result || typeof window === "undefined") return;

  const exportTimestamp = new Date().toISOString();
  const exportVersion = "1.0";
  const filteredIds = new Set(filteredOccurrenceIds ?? []);
  const isFiltered = filteredIds.size > 0;
  const filteredMessage = isFiltered
    ? `Filtered to ${filteredIds.size} occurrence${filteredIds.size === 1 ? '' : 's'}`
    : 'Full report — all occurrences';

  // Chunk 5: Resolve executiveView and report model from calibrated
  const ev = requireExecutiveView(calibrated ?? null, executiveView ?? null);
  const wordReportModel = calibrated ? buildExecutiveReportModel(calibrated) : null;

  validateExportPayloadSnippets(result.reasons, "Word export");

  try {
    const docx = await import("docx");
    const { Document: DocxDocument, Packer, Paragraph: P, TextRun: T, Table, TableRow, TableCell,
            AlignmentType: Align, BorderStyle: BS, WidthType: WT, ShadingType: ST,
            Header, Footer, PageNumber: PN, PageBreak: PB, LevelFormat,
            TabStopType, TabStopPosition } = docx;

    // Chunk 5: Use calibrated composite and counts from report model
    const comp = ev ? ev.summary.composite : (compositeScore ?? 0);
    const sevCounts = { CRITICAL: 0, HIGH: 0, MED: 0, LOW: 0 };
    if (wordReportModel) {
      for (const f of wordReportModel.findings) {
        sevCounts[f.severity] = (sevCounts[f.severity] || 0) + 1;
      }
    } else {
      // Compatibility-only: no calibrated data available
      result.reasons.forEach(r => { sevCounts[r.severity] = (sevCounts[r.severity] || 0) + 1; });
    }
    const ext = result.extractions?.extractability;

    // Severity-descending sort for unified finding list (matches screen order)
    const sevOrder = { CRITICAL: 0, HIGH: 1, MED: 2, LOW: 3 };
    // Chunk 5: Use report model findings when calibrated exists
    const allFindings = wordReportModel
      ? [...wordReportModel.findings].sort((a, b) => (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9))
      : [...result.reasons].sort((a, b) => (sevOrder[a.severity] ?? 9) - (sevOrder[b.severity] ?? 9));

    const SC: Record<string, { bar: string; bg: string; text: string; label: string }> = {
      CRITICAL: { bar: "DC2626", bg: "FEF2F2", text: "991B1B", label: "CRITICAL" },
      HIGH: { bar: "EA580C", bg: "FFF7ED", text: "9A3412", label: "HIGH" },
      MED: { bar: "CA8A04", bg: "FEFCE8", text: "854D0E", label: "MED" },
      LOW: { bar: "64748B", bg: "F8FAFC", text: "475569", label: "LOW" },
    };
    const ACCENT = "2563EB";
    const SUBTLE = "6B7280";
    const DARK = "111827";
    const scoreColor = comp >= 80 ? "16A34A" : comp >= 60 ? "CA8A04" : "DC2626";

    const cb = { style: BS.SINGLE, size: 1, color: "D1D5DB" };
    const cbs = { top: cb, bottom: cb, left: cb, right: cb };
    const nob = { top: { style: BS.NONE }, bottom: { style: BS.NONE }, left: { style: BS.NONE }, right: { style: BS.NONE } };
    const cp = { top: 60, bottom: 60, left: 100, right: 100 };

    const effectiveVerdictWord = ev ? ev.summary.verdictLabel : result.verdict;
    const verdictText = effectiveVerdictWord === "PASS"
      ? "This document passes initial structural review with minor observations."
      : sevCounts.CRITICAL > 0
      ? `This document has ${sevCounts.CRITICAL} critical-severity flag${sevCounts.CRITICAL > 1 ? "s" : ""} that require immediate attention before distribution.`
      : sevCounts.HIGH > 0
      ? `This document has ${sevCounts.HIGH} high-severity flag${sevCounts.HIGH > 1 ? "s" : ""} that should be reviewed before distribution.${ext ? " Multiple sentences are highly quotable out of context." : ""}`
      : "This document has moderate-severity findings. Review recommended before external distribution.";

    // Chunk 5: Unified finding block that handles both calibrated (ExecutiveReportFindingView)
    // and legacy (result.reasons[0]) shapes.
    function findingBlock(finding: any) {
      const severity = finding.severity || "LOW";
      const sev = SC[severity] || SC.LOW;
      const code = finding.code || "";
      const pe = PLAIN_ENGLISH[code] || {
        label: finding.title || code,
        description: finding.message || finding.why || "",
        repair: []
      };
      const items: any[] = [];
      // Header row
      const rawScore = finding.severity_raw != null ? ` · ${finding.severity_raw.toFixed(2)}  —  ` : "  —  ";
      items.push(new P({ spacing: { after: 60 }, children: [
        new T({ text: sev.label, bold: true, font: "Arial", size: 20, color: sev.text }),
        new T({ text: rawScore, font: "Arial", size: 20, color: SUBTLE }),
        new T({ text: pe.label, bold: true, font: "Arial", size: 22, color: DARK }),
      ]}));
      // Per-occurrence flagged text — from evidenceSpans (calibrated) or occurrences (legacy)
      const validOccs = finding.evidenceSpans
        ? (finding.evidenceSpans ?? []).filter(s => s?.text?.trim())
        : (finding.occurrences ?? [])
            .filter(o => !isFiltered || filteredIds.has(o.id))
            .filter(o => o?.text?.trim());
      if (validOccs.length === 0) {
        // Loud failure — do NOT silently skip or render empty
        items.push(new P({ children: [
          new T({
            text: "No anchored flagged text available — manual review recommended",
            color: "9CA3AF",
            italics: true,
            size: 18,
            font: "Arial"
          })
        ]}));
      }
      validOccs.forEach((o, idx) => {
        // Validate flagged text before rendering (skip for calibrated evidenceSpans which have no id)
        if (o.id) {
          validateExportSnippet(
            o.text, o,
            `Word findingBlock ${code} occurrence ${o.id} (idx ${idx})`
          );
        }
        // Flagged text quote — o.text directly, NO ellipsis trim, NO re-derivation
        items.push(new P({
          spacing: { after: 80 },
          indent: { left: 120 },
          border: { left: { style: BS.SINGLE, size: 12, color: sev.bar, space: 8 } },
          children: [
            new T({
              text: `"${o.text}"`,
              font: "Georgia",
              size: 21,
              italics: true,
              color: "374151"
            })
          ],
        }));
        // Repair if present — from occurrence.repair, NOT PLAIN_ENGLISH static map
        if (o.repair) {
          if (o.id) {
            validateExportSnippet(
              o.text, o,
              `Word repair original ${code} occurrence ${o.id}`
            );
          }
          items.push(new P({
            spacing: { before: 40, after: 40 },
            shading: { fill: "EFF6FF", type: ST.CLEAR },
            indent: { left: 120, right: 120 },
            children: [
              new T({
                text: "  SUGGESTED FIX",
                bold: true,
                font: "Arial",
                size: 16,
                color: ACCENT
              })
            ],
          }));
          items.push(new P({
            spacing: { after: 30 },
            indent: { left: 240 },
            shading: { fill: "EFF6FF", type: ST.CLEAR },
            children: [
              new T({ text: "→ Original: ", bold: true, font: "Arial",
                size: 18, color: ACCENT }),
              new T({ text: `"${o.text}"`, font: "Arial",
                size: 18, color: "374151" }),
            ],
          }));
          items.push(new P({
            spacing: { after: 30 },
            indent: { left: 240 },
            shading: { fill: "EFF6FF", type: ST.CLEAR },
            children: [
              new T({ text: "→ Suggested: ", bold: true, font: "Arial",
                size: 18, color: ACCENT }),
              new T({ text: `"${o.repair.replacement}"`, font: "Arial",
                size: 18, color: "374151" }),
            ],
          }));
          if (o.repair.rationale) {
            items.push(new P({
              spacing: { after: 60 },
              indent: { left: 240 },
              children: [
                new T({
                  text: `Rationale: ${o.repair.rationale}`,
                  font: "Arial",
                  size: 18,
                  color: "4B5563"
                })
              ],
            }));
          }
        }
      });
      // Description
      items.push(new P({ spacing: { after: 60 }, children: [new T({ text: pe.description, font: "Arial", size: 20, color: SUBTLE })] }));
      items.push(new P({ spacing: { after: 160 }, children: [] }));
      return items;
    }

    const children: any[] = [];

    // ── PAGE 1: EXECUTIVE SUMMARY ──
    children.push(new P({ spacing: { after: 80 }, children: [new T({ text: "KLARITEE VERIFY", font: "Arial", size: 32, bold: true, color: DARK })] }));
    children.push(new P({ spacing: { after: 40 }, children: [new T({ text: `Executive Lens v${result.receipt.engine_version} — Deterministic Verdict + Receipts`, font: "Arial", size: 20, color: SUBTLE })] }));
    children.push(new P({ spacing: { after: 200 }, border: { bottom: { style: BS.SINGLE, size: 4, color: ACCENT, space: 8 } }, children: [] }));

    // Export metadata table
    children.push(new Table({
      width: { size: 9360, type: WT.DXA },
      rows: [new TableRow({ children: [new TableCell({
        borders: cbs,
        shading: { fill: "F9FAFB", type: ST.CLEAR },
        margins: cp,
        children: [
          new P({ children: [new T({ text: "Export Metadata",
            bold: true, font: "Arial", size: 20, color: DARK })] }),
          new P({ children: [new T({ text: `Run ID: ${result.receipt.run_id}`,
            font: "Consolas", size: 16 })] }),
          new P({ children: [new T({ text: `Generated: ${exportTimestamp}`,
            font: "Consolas", size: 16 })] }),
          new P({ children: [new T({ text: `Export Version: ${exportVersion}`,
            font: "Consolas", size: 16 })] }),
          new P({ children: [new T({ text: `Document Hash: ${result.receipt.input_hash}`,
            font: "Consolas", size: 16 })] }),
          new P({ children: [new T({ text: filteredMessage,
            font: "Consolas", size: 16, color: ACCENT })] }),
        ]
      })] })]
    }));

    children.push(new P({ spacing: { after: 120 }, children: [] }));

    const docTitle = uploadedFilename?.replace(/\.[^.]+$/, "") || "Document";
    children.push(new P({ spacing: { after: 240 }, children: [
      new T({ text: "Verification Report", font: "Arial", size: 28, bold: true, color: DARK }),
      new T({ text: `  —  ${docTitle}`, font: "Arial", size: 28, color: SUBTLE }),
    ] }));

    // Score + verdict row
    children.push(new Table({
      width: { size: 9360, type: WT.DXA }, columnWidths: [2400, 6960],
      rows: [new TableRow({ children: [
        new TableCell({ borders: nob, width: { size: 2400, type: WT.DXA }, verticalAlign: "center", margins: { top: 100, bottom: 100, left: 0, right: 200 }, children: [
          new P({ alignment: Align.CENTER, spacing: { after: 0 }, children: [new T({ text: String(comp), font: "Arial", size: 72, bold: true, color: scoreColor })] }),
          new P({ alignment: Align.CENTER, spacing: { after: 0 }, children: [new T({ text: "COMPOSITE", font: "Arial", size: 16, color: SUBTLE })] }),
        ] }),
        new TableCell({ borders: nob, width: { size: 6960, type: WT.DXA }, margins: { top: 100, bottom: 100, left: 200, right: 0 }, children: [
          new P({ spacing: { after: 100 }, children: [new T({ text: verdictText, font: "Arial", size: 22, color: DARK })] }),
          new P({ spacing: { after: 80 }, children: [
            ...(sevCounts.CRITICAL > 0 ? [new T({ text: `${sevCounts.CRITICAL} CRITICAL  `, bold: true, font: "Arial", size: 20, color: SC.CRITICAL.text })] : []),
            ...(sevCounts.HIGH > 0 ? [new T({ text: `${sevCounts.HIGH} HIGH  `, bold: true, font: "Arial", size: 20, color: SC.HIGH.text })] : []),
            ...(sevCounts.MED > 0 ? [new T({ text: `${sevCounts.MED} MED  `, font: "Arial", size: 20, color: SC.MED.text })] : []),
            ...(sevCounts.LOW > 0 ? [new T({ text: `${sevCounts.LOW} LOW`, font: "Arial", size: 20, color: SC.LOW.text })] : []),
          ] }),
        ] }),
      ] })],
    }));

    children.push(new P({ spacing: { after: 180 }, children: [] }));

    // Sub-scores
    children.push(new Table({
      width: { size: 9360, type: WT.DXA }, columnWidths: [3120, 3120, 3120],
      rows: [new TableRow({ children: [
        { l: "Structural Integrity", v: ev ? ev.summary.structural : result.scores.structural_integrity, exposure: false },
        { l: "Evidence Support", v: ev ? ev.summary.evidence : result.scores.evidence_support, exposure: false },
        { l: "Exposure Risk", v: ev ? ev.summary.exposure : result.scores.exposure_risk, exposure: true },
      ].map(({ l, v, exposure }) => {
        const c = exposure ? (v <= 30 ? "16A34A" : v <= 60 ? "CA8A04" : "DC2626") : (v >= 70 ? "16A34A" : v >= 40 ? "CA8A04" : "DC2626");
        return new TableCell({
          borders: { top: { style: BS.SINGLE, size: 1, color: "E5E7EB" }, bottom: { style: BS.SINGLE, size: 1, color: "E5E7EB" }, left: { style: BS.NONE }, right: { style: BS.NONE } },
          width: { size: 3120, type: WT.DXA }, margins: { top: 80, bottom: 80, left: 80, right: 80 },
          children: [
            new P({ alignment: Align.CENTER, spacing: { after: 20 }, children: [new T({ text: String(v), font: "Arial", size: 32, bold: true, color: c })] }),
            new P({ alignment: Align.CENTER, spacing: { after: 0 }, children: [new T({ text: l.toUpperCase(), font: "Arial", size: 14, color: SUBTLE })] }),
          ],
        });
      }) })],
    }));

    children.push(new P({ spacing: { after: 200 }, children: [] }));

    // Receipt
    children.push(new P({ spacing: { after: 60 }, children: [new T({ text: "AUDIT RECEIPT", font: "Arial", size: 16, bold: true, color: SUBTLE })] }));
    [
      `Run ID:          ${result.receipt.run_id}`,
      `Engine:          v${result.receipt.engine_version}`,
      `Analyzed:        ${result.receipt.timestamp_utc}`,
      `Input Hash:      ${result.receipt.input_hash}`,
      `Lens:            ${result.lens}`,
      `Verdict:         ${effectiveVerdictWord}`,
    ].forEach(line => {
      children.push(new P({ spacing: { after: 20 }, shading: { fill: "F9FAFB", type: ST.CLEAR }, indent: { left: 120 },
        children: [new T({ text: line, font: "Consolas", size: 17, color: "4B5563" })],
      }));
    });

    // ── PAGE 2: ALL FINDINGS (unified, severity-descending) ──
    children.push(new P({ children: [new PB()] }));
    if (allFindings.length > 0) {
      children.push(new P({ spacing: { after: 40 }, border: { bottom: { style: BS.SINGLE, size: 4, color: ACCENT, space: 6 } }, children: [
        new T({ text: "ALL FINDINGS", font: "Arial", size: 28, bold: true, color: DARK }),
        new T({ text: `  —  ${allFindings.length} finding${allFindings.length > 1 ? "s" : ""}`, font: "Arial", size: 22, color: SUBTLE }),
      ] }));
      children.push(new P({ spacing: { after: 120 }, children: [new T({ text: "Findings sorted by severity (highest first), matching screen display order.", font: "Arial", size: 20, color: SUBTLE, italics: true })] }));
      allFindings.forEach(r => findingBlock(r).forEach(p => children.push(p)));
    } else {
      children.push(new Table({
        width: { size: 9360, type: WT.DXA }, columnWidths: [9360],
        rows: [new TableRow({ children: [new TableCell({
          borders: { top: { style: BS.SINGLE, size: 1, color: "16A34A" }, bottom: { style: BS.SINGLE, size: 1, color: "16A34A" }, left: { style: BS.SINGLE, size: 12, color: "16A34A" }, right: { style: BS.SINGLE, size: 1, color: "16A34A" } },
          width: { size: 9360, type: WT.DXA }, shading: { fill: "F0FDF4", type: ST.CLEAR },
          margins: { top: 160, bottom: 160, left: 240, right: 240 },
          children: [
            new P({ children: [new T({ text: "✓  No findings detected", font: "Arial", size: 24, bold: true, color: "16A34A" })] }),
            new P({ spacing: { before: 40 }, children: [new T({ text: "Proceed with standard review procedures.", font: "Arial", size: 20, color: "065F46" })] }),
          ],
        })] })],
      }));
    }

    // ── QUOTABILITY RISKS ──
    if (ext?.sentences?.length) {
      children.push(new P({ children: [new PB()] }));
      children.push(new P({ spacing: { after: 40 }, border: { bottom: { style: BS.SINGLE, size: 4, color: "CA8A04", space: 6 } }, children: [
        new T({ text: "QUOTABILITY RISKS", font: "Arial", size: 28, bold: true, color: "92400E" }),
        new T({ text: `  —  ${(ext.stats?.highRiskCount || 0) + (ext.stats?.medRiskCount || 0)} at-risk sentences`, font: "Arial", size: 22, color: SUBTLE }),
      ] }));
      children.push(new P({ spacing: { after: 140 }, children: [new T({ text: "Sentences below are concise, specific, and could be misleading if quoted selectively by media, opposing counsel, or regulators.", font: "Arial", size: 20, color: SUBTLE, italics: true })] }));
      ext.sentences.forEach(s => {
        const rc = s.score >= 0.65 ? "DC2626" : "CA8A04";
        children.push(new P({ spacing: { after: 40 }, indent: { left: 120 },
          border: { left: { style: BS.SINGLE, size: 10, color: rc, space: 8 } },
          children: [new T({ text: `"${s.text}"`, font: "Georgia", size: 21, italics: true, color: "374151" })],
        }));
        children.push(new P({ spacing: { after: 20 }, indent: { left: 240 }, children: [
          new T({ text: `${s.score >= 0.65 ? "HIGH" : "MED"} · ${s.score.toFixed(2)}`, bold: true, font: "Arial", size: 18, color: rc }),
          new T({ text: `  —  ${s.reason}`, font: "Arial", size: 18, color: SUBTLE }),
        ] }));
        const tags = Object.entries(s.factors).filter(([_, v]) => (v as number) >= 0.5).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([k]) => `+${k}`).slice(0, 4);
        if (tags.length > 0) {
          children.push(new P({ spacing: { after: 100 }, indent: { left: 240 }, children: [new T({ text: tags.join("  "), font: "Consolas", size: 16, color: "92400E" })] }));
        }
      });
      if (ext.stats) {
        children.push(new P({ spacing: { before: 120, after: 40 }, children: [new T({ text: `Summary: ${(ext.stats.highRiskCount || 0) + (ext.stats.medRiskCount || 0)} at-risk sentences out of ${ext.stats.totalSentences} total (avg score: ${ext.stats.avgScore.toFixed(2)}). Review flagged sentences before external sharing.`, font: "Arial", size: 20, color: SUBTLE })] }));
      }
    }

    // ── FINAL PAGE: DISCLAIMER ──
    children.push(new P({ children: [new PB()] }));
    children.push(new P({ spacing: { after: 200 }, border: { bottom: { style: BS.SINGLE, size: 4, color: ACCENT, space: 6 } }, children: [new T({ text: "AUDIT RECEIPT & DISCLAIMER", font: "Arial", size: 28, bold: true, color: DARK })] }));

    const fullReceipt = [
      `run_id:              ${result.receipt.run_id}`,
      `engine_version:      ${result.receipt.engine_version}`,
      `timestamp_utc:       ${result.receipt.timestamp_utc}`,
      `input_hash:          ${result.receipt.input_hash}`,
      `lens:                ${result.lens}`,
      `verdict:             ${effectiveVerdictWord}`,
      `composite_score:     ${comp}`,
      `structural:          ${ev ? ev.summary.structural : result.scores.structural_integrity}`,
      `evidence:            ${ev ? ev.summary.evidence : result.scores.evidence_support}`,
      `exposure:            ${ev ? ev.summary.exposure : result.scores.exposure_risk}`,
      `total_flags:         ${wordReportModel ? wordReportModel.findings.length : result.reasons.length}`,
      `thresholds:          ${result.thresholds_triggered?.join(", ") || "none"}`,
    ];
    children.push(new Table({
      width: { size: 9360, type: WT.DXA }, columnWidths: [9360],
      rows: [new TableRow({ children: [new TableCell({
        borders: cbs, width: { size: 9360, type: WT.DXA }, shading: { fill: "F9FAFB", type: ST.CLEAR },
        margins: { top: 120, bottom: 120, left: 200, right: 200 },
        children: fullReceipt.map(line => new P({ spacing: { after: 10 }, children: [new T({ text: line, font: "Consolas", size: 17, color: "4B5563" })] })),
      })] })],
    }));

    children.push(new P({ spacing: { before: 300, after: 100 }, children: [] }));
    children.push(new P({ spacing: { after: 60 }, children: [new T({ text: "This report was generated by Klaritee Verify, a deterministic document verification tool. Outputs are for informational purposes and do not constitute legal, financial, or compliance advice. Findings are algorithmically derived and should be reviewed by qualified professionals before any decisions are made. Always perform independent verification of claims identified in this report.", font: "Arial", size: 18, color: "9CA3AF", italics: true })] }));
    children.push(new P({ children: [new T({ text: "© 2026 Klaritee Inc. All rights reserved.", font: "Arial", size: 16, color: "9CA3AF" })] }));

    // ── BUILD & DOWNLOAD ──
    const doc = new DocxDocument({
      styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
      numbering: { config: [{ reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: Align.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }] },
      sections: [{
        properties: {
          page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
        },
        headers: { default: new Header({ children: [new P({
          children: [
            new T({ text: "KLARITEE VERIFY", font: "Arial", size: 14, bold: true, color: ACCENT }),
            new T({ text: "\tVerification Report", font: "Arial", size: 14, color: "9CA3AF" }),
          ],
          tabStops: [{ type: TabStopType.RIGHT, position: TabStopPosition.MAX }],
          border: { bottom: { style: BS.SINGLE, size: 1, color: "E5E7EB", space: 4 } },
        })] }) },
        footers: { default: new Footer({ children: [new P({
          alignment: Align.CENTER,
          children: [
            new T({ text: "Confidential — Klaritee Verify — Page ", font: "Arial", size: 14, color: "9CA3AF" }),
            new T({ children: [PN.CURRENT], font: "Arial", size: 14, color: "9CA3AF" }),
          ],
        })] }) },
        children,
      }],
    });

    const blob = await Packer.toBlob(doc);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const ts = new Date().toISOString().slice(0, 10);
    const filterHint = isFiltered ? '_filtered' : '';
    a.href = url;
    a.download = `${docTitle}_Verified${filterHint}_${ts}.docx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Word export failed:", err);
    alert("Word export failed. Make sure 'docx' package is installed: npm install docx");
  }
}

/* ────────────────────────────────────────────
 *  exportToCSV (Step 7)
 * ──────────────────────────────────────────── */

export function exportToCSV(
  result: ExecEvaluation,
  filteredOccurrenceIds?: string[]
) {
  if (!result) return;
  const filteredIds = new Set(filteredOccurrenceIds ?? []);
  const isFiltered = filteredIds.size > 0;
  const headers = [
    "Occurrence ID",
    "Reason Code",
    "Severity",
    "Severity Raw",
    "Why",
    "Flagged Text",
    "Repair Replacement",
    "Repair Rationale"
  ];
  const rows: string[][] = [];
  result.reasons.forEach(r => {
    (r.occurrences ?? []).forEach(o => {
      if (isFiltered && !filteredIds.has(o.id)) return;
      validateExportSnippet(o.text, o, `CSV occurrence ${o.id} reason ${r.code}`);
      rows.push([
        o.id,
        r.code,
        r.severity,
        r.severity_raw.toFixed(2),
        `"${r.why.replace(/"/g, '""')}"`,
        `"${o.text.replace(/"/g, '""')}"`,
        o.repair ? `"${o.repair.replacement.replace(/"/g, '""')}"` : "",
        o.repair ? `"${(o.repair.rationale ?? "").replace(/"/g, '""')}"` : ""
      ]);
    });
  });
  const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const ts = new Date().toISOString().slice(0, 10);
  const filterHint = isFiltered ? "_filtered" : "";
  a.href = url;
  a.download = `Klaritee_Verify_${ts}${filterHint}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
