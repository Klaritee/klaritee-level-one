// @ts-nocheck
"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import { lightColors, type ThemeColors } from "@/lib/ui/theme";
import { MethodologyGapsCard } from "../EvalComponents";
import { getSourceLabel, getDocumentTypeLabel } from "../../lib/evaluationState";

let colors: ThemeColors = lightColors;
export function setColors(c: ThemeColors) { colors = c; }

interface ReviewTabProps {
  result: ExecEvaluation;
  source: string;
  documentType: string;
  text: string;
  exportToPDF: () => void;
  exportToWord: () => void;
  exportCertificate: () => void;
}

export default function ReviewTab({
  result, source, documentType, text, exportToPDF, exportToWord, exportCertificate,
}: ReviewTabProps) {
  return (
    <div suppressHydrationWarning style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {Array.isArray(result.extractions?.methodologyGaps) && result.extractions.methodologyGaps.length > 0 && (
        <MethodologyGapsCard gaps={result.extractions.methodologyGaps} />
      )}

      {result.thresholds_triggered?.length > 0 && (
        <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
          <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Thresholds Triggered ({result.thresholds_triggered.length})</span>
          <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", gap: 8 }}>
            {result.thresholds_triggered.map((threshold, idx) => {
              const isFail = threshold.startsWith("FAIL");
              const tc = isFail ? colors.fail : colors.warn;
              return (
                <span key={idx} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 4, backgroundColor: tc.bg, border: `1px solid ${tc.border}`, fontSize: 10, color: tc.text, fontFamily: "'SF Mono', Monaco, monospace" }}>
                  <span style={{ width: 5, height: 5, backgroundColor: tc.text, borderRadius: "50%", flexShrink: 0 }} />
                  {threshold}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
        <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Export Options</span>
        <div style={{ marginTop: 16, display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { label: "📄 PDF Report", fn: exportToPDF },
            { label: "📝 Word Report", fn: exportToWord },
            { label: "🏛️ Verification Certificate", fn: exportCertificate },
          ].map(({ label, fn }) => (
            <button key={label} onClick={fn} style={{ padding: "10px 18px", borderRadius: 8, border: `1px solid ${colors.border}`, backgroundColor: "transparent", color: colors.textMuted, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 8, transition: "background 0.15s ease" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = colors.borderLight; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"; }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
        <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Audit Receipt</span>
        <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 8, fontFamily: "'SF Mono', Monaco, monospace", fontSize: 11 }}>
          {[
            { label: "run_id", value: result.receipt.run_id },
            { label: "engine_version", value: result.receipt.engine_version },
            { label: "timestamp_utc", value: new Date(result.receipt.timestamp_utc).toLocaleString() },
            { label: "input_hash", value: result.receipt.input_hash },
            { label: "lens", value: result.lens },
            { label: "verdict", value: result.verdict },
            { label: "source", value: getSourceLabel(source) },
            { label: "document_type", value: getDocumentTypeLabel(documentType) },
            { label: "input_chars", value: text.length.toLocaleString() },
            { label: "total_flags", value: String(result.reasons.length) },
          ].map((row, idx) => (
            <div key={idx} style={{ display: "flex", justifyContent: "space-between", padding: "8px 12px", backgroundColor: colors.bg, borderRadius: 6, border: `1px solid ${colors.borderLight}` }}>
              <span style={{ color: colors.textDim }}>{row.label}</span>
              <span style={{ color: colors.textMuted, wordBreak: "break-all", textAlign: "right", maxWidth: "65%" }}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}