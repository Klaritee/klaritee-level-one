// @ts-nocheck
"use client";

import React from "react";
import Link from "next/link";
import type { ExecEvaluation } from "@/lib/engine/types";
import { darkColors, type ThemeColors } from "@/lib/ui/theme";
import {
  FlagSpan,
  CompareScoreCard,
} from "./ResultCards";
import {
  highlightDatesInText,
  highlightPhrasesRich,
  type EnrichedSpan,
} from "../lib/evaluationState";

let colors: ThemeColors = darkColors;
export function setColors(c: ThemeColors) { colors = c; }

interface CompareModeProps {
  result: ExecEvaluation | null;
  result2: ExecEvaluation | null;
  text: string;
  text2: string;
  setText: (v: string) => void;
  setText2: (v: string) => void;
  compositeScore: number | null;
  compositeScore2: number | null;
  lens: string;
  setMode: (v: "single" | "compare") => void;
  setResult2: (v: ExecEvaluation | null) => void;
  setShowAnalysisA: (v: boolean) => void;
  setShowAnalysisB: (v: boolean) => void;
  setUploadedFilename: (v: string | null) => void;
  setUploadedFilename2: (v: string | null) => void;
  extractedDates: string[];
  extractedDates2: string[];
  showDates: boolean;
  setShowDates: (v: boolean) => void;
  showDates2: boolean;
  setShowDates2: (v: boolean) => void;
  highlightDates: boolean;
  setHighlightDates: (v: boolean) => void;
  highlightDates2: boolean;
  setHighlightDates2: (v: boolean) => void;
  showAnalysisA: boolean;
  showAnalysisB: boolean;
  flaggedPhrases: string[];
  flaggedPhrases2: string[];
  enrichedSpans: EnrichedSpan[];
  enrichedSpans2: EnrichedSpan[];
  handleDrop: (e: React.DragEvent, isSecond: boolean) => void;
  handleDragOver: (e: React.DragEvent) => void;
  handleFileUpload: (file: File, isSecond: boolean) => void;
  uploadingFile: string | false;
  uploadingFile2: string | false;
  uploadedFilename: string | null;
  uploadedFilename2: string | null;
  fileInputRef: React.RefObject<HTMLInputElement>;
  fileInputRef2: React.RefObject<HTMLInputElement>;
  onEvaluateBoth: () => void;
  canRun: boolean;
  canRun2: boolean;
  loading: boolean;
  loading2: boolean;
}

export default function CompareMode({
  result, result2, text, text2, setText, setText2,
  compositeScore, compositeScore2, lens,
  setMode, setResult2, setShowAnalysisA, setShowAnalysisB,
  setUploadedFilename, setUploadedFilename2,
  extractedDates, extractedDates2,
  showDates, setShowDates, showDates2, setShowDates2,
  highlightDates, setHighlightDates, highlightDates2, setHighlightDates2,
  showAnalysisA, showAnalysisB,
  flaggedPhrases, flaggedPhrases2,
  enrichedSpans, enrichedSpans2,
  handleDrop, handleDragOver, handleFileUpload,
  uploadingFile, uploadingFile2, uploadedFilename, uploadedFilename2,
  fileInputRef, fileInputRef2,
  onEvaluateBoth, canRun, canRun2, loading, loading2,
}: CompareModeProps) {
  return (
    <div suppressHydrationWarning style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Back to Results button */}
      {result && (
        <div style={{ display: "flex", gap: 8, alignSelf: "flex-start" }}>
          <button
            onClick={() => { setMode("single"); setResult2(null); setText2(""); setShowAnalysisA(false); setShowAnalysisB(false); setUploadedFilename2(null); }}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              padding: "8px 16px", borderRadius: 6,
              border: `1px solid rgba(96, 165, 250, 0.3)`,
              backgroundColor: colors.accentBlueBg,
              color: "#60a5fa", fontSize: 12, fontWeight: 500,
              cursor: "pointer", transition: "background-color 0.15s ease",
            }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = "rgba(96, 165, 250, 0.15)"; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = "rgba(96, 165, 250, 0.08)"; }}
          >
            ← Back to Results
          </button>
          <Link href="/runs" style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 6, border: `1px solid ${colors.border}`, backgroundColor: "transparent", color: colors.textDim, fontSize: 12, fontWeight: 500, textDecoration: "none", cursor: "pointer" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>History</Link>
        </div>
      )}
      <div className="compare-inputs">
        <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Version A (Original)</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {text.length > 0 && extractedDates.length > 0 && (
                <div style={{ position: "relative" }}>
                  <button onClick={() => setShowDates(!showDates)}
                    style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${showDates ? colors.date.border : colors.border}`, backgroundColor: showDates ? colors.date.bg : "transparent", color: showDates ? colors.date.text : colors.textDim, fontSize: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                    📅 {extractedDates.length}
                  </button>
                  {showDates && (
                    <div className="dates-dropdown">
                      <div style={{ fontSize: 10, color: colors.date.text, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, fontWeight: 600 }}>Dates Found ({extractedDates.length})</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {extractedDates.map((date, idx) => (<div key={idx} style={{ fontSize: 12, color: colors.textMuted, padding: "6px 8px", backgroundColor: "rgba(168, 85, 247, 0.1)", borderRadius: 4, fontFamily: "'SF Mono', Monaco, monospace" }}>{date}</div>))}
                      </div>
                      <button
                        onClick={() => setHighlightDates(!highlightDates)}
                        style={{ marginTop: 8, width: "100%", padding: "8px 12px", borderRadius: 4, border: `1px solid ${highlightDates ? colors.date.border : colors.border}`, backgroundColor: highlightDates ? colors.date.bg : "transparent", color: highlightDates ? colors.date.text : colors.textMuted, fontSize: 11, cursor: "pointer", fontWeight: 500 }}
                      >
                        {highlightDates ? "✓ Highlighting On" : "Highlight in Text"}
                      </button>
                    </div>
                  )}
                </div>
              )}
              {result && flaggedPhrases.length > 0 && (
                <button onClick={() => setShowAnalysisA(!showAnalysisA)} style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${colors.border}`, backgroundColor: showAnalysisA ? colors.borderLight : "transparent", color: showAnalysisA ? colors.textMuted : colors.textDim, fontSize: 10, cursor: "pointer" }}>{showAnalysisA ? "✓" : "Flags"}</button>
              )}
              <span style={{ fontSize: 11, color: colors.textDim }}>{text.length.toLocaleString()}</span>
            </div>
          </div>
          {highlightDates && extractedDates.length > 0 ? (
            <div style={{ width: "100%", height: 180, backgroundColor: colors.bg, border: `1px solid ${colors.date.border}`, borderRadius: 8, padding: 16, fontSize: 13, fontFamily: "'SF Mono', Monaco, 'Courier New', monospace", color: colors.textMuted, lineHeight: 1.7, overflowY: "auto" }}>
              {highlightDatesInText(text, extractedDates).map((segment, idx) => (<span key={idx} style={{ backgroundColor: segment.highlighted ? "rgba(168, 85, 247, 0.3)" : "transparent", borderRadius: segment.highlighted ? 2 : 0, padding: segment.highlighted ? "2px 1px" : 0, borderBottom: segment.highlighted ? "2px solid #c084fc" : "none" }}>{segment.text}</span>))}
            </div>
          ) : showAnalysisA && result ? (
            <div style={{ width: "100%", height: 180, backgroundColor: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 8, padding: 16, fontSize: 13, fontFamily: "'SF Mono', Monaco, 'Courier New', monospace", color: colors.textMuted, lineHeight: 1.7, overflowY: "auto" }}>
              {highlightPhrasesRich(text, enrichedSpans).map((segment, idx) => (<FlagSpan key={idx} segment={segment} />))}
            </div>
          ) : (
            <>
            <div onDrop={(e) => handleDrop(e, false)} onDragOver={handleDragOver} style={{ position: "relative" }}>
              {uploadingFile && (
                <div style={{ position: "absolute", inset: 0, backgroundColor: colors.uploadOverlay, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10, border: `2px dashed ${colors.border}` }}>
                  <span style={{ fontSize: 12, color: colors.textDim }}>Extracting from {uploadingFile}...</span>
                </div>
              )}
              <textarea value={text} onChange={(e) => { setText((e.target as HTMLTextAreaElement).value); setUploadedFilename(null); }} placeholder="Paste original text or drop a file..." style={{ width: "100%", height: 180, backgroundColor: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 8, padding: 16, fontSize: 13, fontFamily: "'SF Mono', Monaco, monospace", color: colors.textMuted, resize: "none", outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.doc,.txt,.md" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f, false); e.target.value = ""; }} />
              <button onClick={() => fileInputRef.current?.click()} style={{ fontSize: 10, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 4, padding: "2px 8px", cursor: "pointer" }}>📎 Upload</button>
              {uploadedFilename && <span style={{ fontSize: 10, color: colors.textDim }}>📎 {uploadedFilename}</span>}
            </div>
            </>
          )}
        </div>

        <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Version B (Revised)</span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {text2.length > 0 && extractedDates2.length > 0 && (
                <div style={{ position: "relative" }}>
                  <button onClick={() => setShowDates2(!showDates2)}
                    style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${showDates2 ? colors.date.border : colors.border}`, backgroundColor: showDates2 ? colors.date.bg : "transparent", color: showDates2 ? colors.date.text : colors.textDim, fontSize: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
                    📅 {extractedDates2.length}
                  </button>
                  {showDates2 && (
                    <div className="dates-dropdown">
                      <div style={{ fontSize: 10, color: colors.date.text, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, fontWeight: 600 }}>Dates Found ({extractedDates2.length})</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {extractedDates2.map((date, idx) => (<div key={idx} style={{ fontSize: 12, color: colors.textMuted, padding: "6px 8px", backgroundColor: "rgba(168, 85, 247, 0.1)", borderRadius: 4, fontFamily: "'SF Mono', Monaco, monospace" }}>{date}</div>))}
                      </div>
                      <button
                        onClick={() => setHighlightDates2(!highlightDates2)}
                        style={{ marginTop: 8, width: "100%", padding: "8px 12px", borderRadius: 4, border: `1px solid ${highlightDates2 ? colors.date.border : colors.border}`, backgroundColor: highlightDates2 ? colors.date.bg : "transparent", color: highlightDates2 ? colors.date.text : colors.textMuted, fontSize: 11, cursor: "pointer", fontWeight: 500 }}
                      >
                        {highlightDates2 ? "✓ Highlighting On" : "Highlight in Text"}
                      </button>
                    </div>
                  )}
                </div>
              )}
              {result2 && flaggedPhrases2.length > 0 && (
                <button onClick={() => setShowAnalysisB(!showAnalysisB)} style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${colors.border}`, backgroundColor: showAnalysisB ? colors.borderLight : "transparent", color: showAnalysisB ? colors.textMuted : colors.textDim, fontSize: 10, cursor: "pointer" }}>{showAnalysisB ? "✓" : "Flags"}</button>
              )}
              <span style={{ fontSize: 11, color: colors.textDim }}>{text2.length.toLocaleString()}</span>
            </div>
          </div>
          {highlightDates2 && extractedDates2.length > 0 ? (
            <div style={{ width: "100%", height: 180, backgroundColor: colors.bg, border: `1px solid ${colors.date.border}`, borderRadius: 8, padding: 16, fontSize: 13, fontFamily: "'SF Mono', Monaco, 'Courier New', monospace", color: colors.textMuted, lineHeight: 1.7, overflowY: "auto" }}>
              {highlightDatesInText(text2, extractedDates2).map((segment, idx) => (<span key={idx} style={{ backgroundColor: segment.highlighted ? "rgba(168, 85, 247, 0.3)" : "transparent", borderRadius: segment.highlighted ? 2 : 0, padding: segment.highlighted ? "2px 1px" : 0, borderBottom: segment.highlighted ? "2px solid #c084fc" : "none" }}>{segment.text}</span>))}
            </div>
          ) : showAnalysisB && result2 ? (
            <div style={{ width: "100%", height: 180, backgroundColor: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 8, padding: 16, fontSize: 13, fontFamily: "'SF Mono', Monaco, 'Courier New', monospace", color: colors.textMuted, lineHeight: 1.7, overflowY: "auto" }}>
              {highlightPhrasesRich(text2, enrichedSpans2).map((segment, idx) => (<FlagSpan key={idx} segment={segment} />))}
            </div>
          ) : (
            <>
            <div onDrop={(e) => handleDrop(e, true)} onDragOver={handleDragOver} style={{ position: "relative" }}>
              {uploadingFile2 && (
                <div style={{ position: "absolute", inset: 0, backgroundColor: colors.uploadOverlay, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10, border: `2px dashed ${colors.border}` }}>
                  <span style={{ fontSize: 12, color: colors.textDim }}>Extracting from {uploadingFile2}...</span>
                </div>
              )}
              <textarea value={text2} onChange={(e) => { setText2((e.target as HTMLTextAreaElement).value); setUploadedFilename2(null); }} placeholder="Paste revised text or drop a file..." style={{ width: "100%", height: 180, backgroundColor: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 8, padding: 16, fontSize: 13, fontFamily: "'SF Mono', Monaco, monospace", color: colors.textMuted, resize: "none", outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
              <input ref={fileInputRef2} type="file" accept=".pdf,.docx,.doc,.txt,.md" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f, true); e.target.value = ""; }} />
              <button onClick={() => fileInputRef2.current?.click()} style={{ fontSize: 10, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 4, padding: "2px 8px", cursor: "pointer" }}>📎 Upload</button>
              {uploadedFilename2 && <span style={{ fontSize: 10, color: colors.textDim }}>📎 {uploadedFilename2}</span>}
            </div>
            </>
          )}
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "center" }}>
        <button onClick={onEvaluateBoth} disabled={!canRun || !canRun2 || loading || loading2}
          style={{ padding: "14px 32px", backgroundColor: canRun && canRun2 && !loading && !loading2 ? colors.btnPrimaryBg : colors.btnDisabledBg, color: canRun && canRun2 && !loading && !loading2 ? colors.btnPrimaryText : colors.textDim, fontWeight: 500, borderRadius: 8, border: "none", cursor: canRun && canRun2 && !loading && !loading2 ? "pointer" : "not-allowed", fontSize: 14, width: "100%", maxWidth: 280 }}>
          {loading || loading2 ? "Analyzing..." : "Compare Versions"}
        </button>
      </div>

      {(result || result2) && (
        <div className="compare-results">
          <div>{result ? <CompareScoreCard label="Version A" verdict={result.verdict} composite={compositeScore!} structural={result.scores.structural_integrity} evidence={result.scores.evidence_support} exposure={result.scores.exposure_risk} reasons={result.reasons} lens={lens} /> : <div style={{ padding: 40, textAlign: "center", color: colors.textDim, backgroundColor: colors.cardBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>Awaiting analysis...</div>}</div>
          <div>{result2 ? <CompareScoreCard label="Version B" verdict={result2.verdict} composite={compositeScore2!} structural={result2.scores.structural_integrity} evidence={result2.scores.evidence_support} exposure={result2.scores.exposure_risk} compareComposite={compositeScore} compareStructural={result?.scores.structural_integrity} compareEvidence={result?.scores.evidence_support} compareExposure={result?.scores.exposure_risk} reasons={result2.reasons} lens={lens} /> : <div style={{ padding: 40, textAlign: "center", color: colors.textDim, backgroundColor: colors.cardBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>Awaiting analysis...</div>}</div>
        </div>
      )}

      {result && result2 && (() => {
        // ── Compare Analysis Computations ──
        const delta = compositeScore2! - compositeScore!;
        const codesA = new Set(result.reasons.map(r => r.code));
        const codesB = new Set(result2.reasons.map(r => r.code));
        const resolved = result.reasons.filter(r => !codesB.has(r.code));
        const persisting = result.reasons.filter(r => codesB.has(r.code));
        const introduced = result2.reasons.filter(r => !codesA.has(r.code));

        // Severity counts
        const sevCount = (reasons: ExecEvaluation["reasons"]) => ({
          critical: reasons.filter(r => r.severity === "CRITICAL").length,
          high: reasons.filter(r => r.severity === "HIGH").length,
          med: reasons.filter(r => r.severity === "MED").length,
          low: reasons.filter(r => r.severity === "LOW").length,
        });
        const sevA = sevCount(result.reasons);
        const sevB = sevCount(result2.reasons);

        // Material change classification
        const absDelta = Math.abs(delta);
        const changeClass = absDelta <= 3 ? "Minor Refinement" : absDelta <= 10 ? "Substantive Revision" : "Structural Shift";

        // Residual risk
        const hasResidualCritical = result2.reasons.some(r => r.severity === "CRITICAL");
        const hasResidualHigh = result2.reasons.some(r => r.severity === "HIGH");

        // Rewrite efficiency
        const maxLen = Math.max(text.length, text2.length, 1);
        let charDiffs = 0;
        const shorter = text.length < text2.length ? text : text2;
        const longer = text.length < text2.length ? text2 : text;
        for (let i = 0; i < shorter.length; i++) {
          if (shorter[i] !== longer[i]) charDiffs++;
        }
        charDiffs += longer.length - shorter.length;
        const editPct = Math.round((charDiffs / maxLen) * 100);

        // New flag introduced warning
        const hasNewHighCritical = introduced.some(r => r.severity === "HIGH" || r.severity === "CRITICAL");

        return (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {/* Executive Summary Line */}
            <div style={{ backgroundColor: hasNewHighCritical ? "rgba(153, 27, 27, 0.10)" : "rgba(21, 128, 61, 0.08)", border: `1px solid ${hasNewHighCritical ? colors.fail.border : colors.pass.border}`, borderRadius: 12, padding: 16, textAlign: "center" }}>
              <p style={{ fontSize: 13, color: colors.text, margin: 0, lineHeight: 1.6 }}>
                <strong>{resolved.length}</strong> of {result.reasons.length} original flags resolved.{" "}
                <strong>{persisting.length}</strong> persist.{" "}
                {introduced.length > 0 ? (
                  <span style={{ color: hasNewHighCritical ? colors.fail.text : colors.warn.text }}>
                    <strong>{introduced.length}</strong> new {introduced.length === 1 ? "flag" : "flags"} introduced{hasNewHighCritical ? " — includes HIGH/CRITICAL severity." : "."}
                  </span>
                ) : (
                  <span style={{ color: colors.pass.text }}>No new flags introduced.</span>
                )}
              </p>
            </div>

            {/* Improvement Summary (enhanced) */}
            <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 24 }}>
              <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Improvement Summary</span>

              <div className="improvement-content" style={{ marginTop: 16 }}>
                <div><div style={{ fontSize: 14, color: colors.textDim }}>Version A</div><div className="compare-score" style={{ fontWeight: 300 }}>{compositeScore}</div></div>
                <div className="improvement-arrow">→</div>
                <div><div style={{ fontSize: 14, color: colors.textDim }}>Version B</div><div className="compare-score" style={{ fontWeight: 300 }}>{compositeScore2}</div></div>
                <div className="change-box" style={{ backgroundColor: delta > 0 ? colors.pass.bg : delta < 0 ? colors.fail.bg : colors.low.bg, color: delta > 0 ? colors.pass.text : delta < 0 ? colors.fail.text : colors.textMuted }}>
                  <div style={{ fontSize: 12 }}>Change</div>
                  <div style={{ fontSize: 28, fontWeight: 600 }}>{delta > 0 ? "+" : ""}{delta}</div>
                </div>
              </div>

              {/* Material Change + Rewrite Efficiency row */}
              <div style={{ marginTop: 16, display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
                <span style={{ padding: "4px 12px", fontSize: 11, borderRadius: 4, backgroundColor: absDelta > 10 ? "rgba(168, 85, 247, 0.15)" : absDelta > 3 ? "rgba(59, 130, 246, 0.15)" : "rgba(107, 114, 128, 0.15)", color: absDelta > 10 ? "#c084fc" : absDelta > 3 ? "#60a5fa" : colors.textDim, border: `1px solid ${absDelta > 10 ? "rgba(168, 85, 247, 0.3)" : absDelta > 3 ? "rgba(59, 130, 246, 0.3)" : colors.borderLight}` }}>
                  {changeClass}
                </span>
                <span style={{ padding: "4px 12px", fontSize: 11, borderRadius: 4, backgroundColor: "rgba(107, 114, 128, 0.1)", color: colors.textDim, border: `1px solid ${colors.borderLight}` }}>
                  {editPct}% edited → {delta > 0 ? "+" : ""}{delta} pts
                </span>
              </div>
            </div>

            {/* Severity Distribution Shift */}
            <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16 }}>
              <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Severity Distribution</span>
              <div style={{ marginTop: 12, display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
                {([
                  { label: "Critical", a: sevA.critical, b: sevB.critical, color: colors.critical },
                  { label: "High", a: sevA.high, b: sevB.high, color: colors.high },
                  { label: "Medium", a: sevA.med, b: sevB.med, color: colors.medium },
                  { label: "Low", a: sevA.low, b: sevB.low, color: colors.low },
                ] as const).map(({ label: sLabel, a, b, color: sColor }) => {
                  const d = b - a;
                  return (
                    <div key={sLabel} style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 4, border: `1px solid ${colors.borderLight}`, backgroundColor: d < 0 ? "rgba(34, 197, 94, 0.05)" : d > 0 ? "rgba(239, 68, 68, 0.05)" : "transparent" }}>
                      <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: sColor.text, flexShrink: 0 }} />
                      <span style={{ fontSize: 11, color: colors.textDim }}>{sLabel}:</span>
                      <span style={{ fontSize: 11, color: colors.textMuted, fontWeight: 500 }}>{a} → {b}</span>
                      {d !== 0 && <span style={{ fontSize: 10, fontWeight: 500, color: d < 0 ? colors.pass.text : colors.fail.text }}>{d > 0 ? "+" : ""}{d}</span>}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Flag Delta — Resolved / Persisting / New */}
            <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
              <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Flag Changes</span>

              {resolved.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <span style={{ fontSize: 12 }}>✅</span>
                    <span style={{ fontSize: 11, fontWeight: 500, color: colors.pass.text, textTransform: "uppercase", letterSpacing: "0.04em" }}>Resolved ({resolved.length})</span>
                  </div>
                  {resolved.map((r, idx) => (
                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", marginBottom: 4, borderRadius: 4, backgroundColor: "rgba(12, 31, 61, 0.14)", border: `1px solid rgba(34, 197, 94, 0.15)` }}>
                      <span style={{ fontSize: 11, color: colors.textMuted, fontFamily: "'SF Mono', Monaco, monospace" }}>{r.code}</span>
                      <span style={{ fontSize: 10, color: colors.textDim, textDecoration: "line-through" }}>{r.severity} • {r.severity_raw.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}

              {persisting.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <span style={{ fontSize: 12 }}>⚠️</span>
                    <span style={{ fontSize: 11, fontWeight: 500, color: colors.warn.text, textTransform: "uppercase", letterSpacing: "0.04em" }}>Persisting ({persisting.length})</span>
                  </div>
                  {persisting.map((rA, idx) => {
                    const rB = result2.reasons.find(r => r.code === rA.code);
                    const sevDelta = rB ? rB.severity_raw - rA.severity_raw : 0;
                    const improved = sevDelta < -0.05;
                    const worsened = sevDelta > 0.05;
                    return (
                      <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", marginBottom: 4, borderRadius: 4, backgroundColor: "rgba(146, 64, 14, 0.07)", border: `1px solid rgba(234, 179, 8, 0.15)`, flexWrap: "wrap", gap: 4 }}>
                        <span style={{ fontSize: 11, color: colors.textMuted, fontFamily: "'SF Mono', Monaco, monospace" }}>{rA.code}</span>
                        <span style={{ fontSize: 10, color: improved ? colors.pass.text : worsened ? colors.fail.text : colors.textDim }}>
                          {rA.severity_raw.toFixed(2)} → {rB?.severity_raw.toFixed(2)}{improved ? " ↓ improved" : worsened ? " ↑ worsened" : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {introduced.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                    <span style={{ fontSize: 12 }}>🔴</span>
                    <span style={{ fontSize: 11, fontWeight: 500, color: colors.fail.text, textTransform: "uppercase", letterSpacing: "0.04em" }}>Newly Introduced ({introduced.length})</span>
                  </div>
                  {introduced.map((r, idx) => (
                    <div key={idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 10px", marginBottom: 4, borderRadius: 4, backgroundColor: "rgba(153, 27, 27, 0.08)", border: `1px solid rgba(239, 68, 68, 0.15)` }}>
                      <span style={{ fontSize: 11, color: colors.textMuted, fontFamily: "'SF Mono', Monaco, monospace" }}>{r.code}</span>
                      <span style={{ fontSize: 10, color: colors.fail.text }}>{r.severity} • {r.severity_raw.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              )}

              {resolved.length === 0 && persisting.length === 0 && introduced.length === 0 && (
                <p style={{ marginTop: 12, fontSize: 11, color: colors.textDim }}>No flag changes detected.</p>
              )}
            </div>

            {/* Extractability Delta */}
            {(() => {
              const extA = result.extractions?.extractability;
              const extB = result2.extractions?.extractability;
              if (!extA?.sentences?.length && !extB?.sentences?.length) return null;

              const sensA = (extA?.sentences || []).filter(s => s.score >= 0.45);
              const sensB = (extB?.sentences || []).filter(s => s.score >= 0.45);

              const norm = (t: string) => t.toLowerCase().trim().replace(/[""]/g, '"');
              const textsA = new Set(sensA.map(s => norm(s.text)));
              const textsB = new Set(sensB.map(s => norm(s.text)));

              const resolvedExt = sensA.filter(s => !textsB.has(norm(s.text)));
              const persistingExt = sensA.filter(s => textsB.has(norm(s.text)));
              const introducedExt = sensB.filter(s => !textsA.has(norm(s.text)));

              const avgA = extA?.stats?.avgScore ?? 0;
              const avgB = extB?.stats?.avgScore ?? 0;
              const avgDelta = avgB - avgA;

              if (resolvedExt.length === 0 && persistingExt.length === 0 && introducedExt.length === 0) return null;

              const truncate = (t: string, max: number) => t.length > max ? t.slice(0, max) + "..." : t;

              return (
                <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Extractability Changes — Quotability Risk</span>
                  </div>

                  {/* Stats summary */}
                  <div style={{ display: "flex", gap: 12, marginTop: 10, marginBottom: 14, flexWrap: "wrap" }}>
                    <span style={{ padding: "4px 10px", fontSize: 11, borderRadius: 4, border: `1px solid ${colors.borderLight}`, color: colors.textDim }}>
                      At-risk sentences: {sensA.length} → {sensB.length}
                      {sensB.length !== sensA.length && (
                        <span style={{ color: sensB.length < sensA.length ? colors.pass.text : colors.fail.text, marginLeft: 6 }}>
                          {sensB.length < sensA.length ? "▼" : "▲"} {sensB.length - sensA.length > 0 ? "+" : ""}{sensB.length - sensA.length}
                        </span>
                      )}
                    </span>
                    <span style={{ padding: "4px 10px", fontSize: 11, borderRadius: 4, border: `1px solid ${colors.borderLight}`, color: colors.textDim }}>
                      Avg score: {avgA.toFixed(2)} → {avgB.toFixed(2)}
                      {Math.abs(avgDelta) >= 0.01 && (
                        <span style={{ color: avgDelta < 0 ? colors.pass.text : colors.fail.text, marginLeft: 6 }}>
                          {avgDelta < 0 ? "↓" : "↑"} {avgDelta > 0 ? "+" : ""}{avgDelta.toFixed(2)}
                        </span>
                      )}
                    </span>
                  </div>

                  {resolvedExt.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <span style={{ fontSize: 11 }}>✅</span>
                        <span style={{ fontSize: 10, fontWeight: 500, color: colors.pass.text, textTransform: "uppercase" }}>No longer extractable ({resolvedExt.length})</span>
                      </div>
                      {resolvedExt.map((s, idx) => (
                        <div key={idx} style={{ padding: "5px 10px", marginBottom: 3, borderRadius: 4, backgroundColor: "rgba(34, 197, 94, 0.05)", border: `1px solid rgba(22, 101, 52, 0.10)`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 10, color: colors.textMuted, flex: 1 }}>"{truncate(s.text, 80)}"</span>
                          <span style={{ fontSize: 9, color: colors.textDim, textDecoration: "line-through", flexShrink: 0 }}>{s.score.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {persistingExt.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <span style={{ fontSize: 11 }}>⚠️</span>
                        <span style={{ fontSize: 10, fontWeight: 500, color: colors.warn.text, textTransform: "uppercase" }}>Still extractable ({persistingExt.length})</span>
                      </div>
                      {persistingExt.map((sA, idx) => {
                        const sB = sensB.find(s => norm(s.text) === norm(sA.text));
                        const scoreDelta = sB ? sB.score - sA.score : 0;
                        return (
                          <div key={idx} style={{ padding: "5px 10px", marginBottom: 3, borderRadius: 4, backgroundColor: "rgba(234, 179, 8, 0.05)", border: `1px solid rgba(234, 179, 8, 0.12)`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <span style={{ fontSize: 10, color: colors.textMuted, flex: 1 }}>"{truncate(sA.text, 80)}"</span>
                            <span style={{ fontSize: 9, color: Math.abs(scoreDelta) >= 0.03 ? (scoreDelta < 0 ? colors.pass.text : colors.fail.text) : colors.textDim, flexShrink: 0 }}>
                              {sA.score.toFixed(2)} → {sB?.score.toFixed(2)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {introducedExt.length > 0 && (
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <span style={{ fontSize: 11 }}>🔴</span>
                        <span style={{ fontSize: 10, fontWeight: 500, color: colors.fail.text, textTransform: "uppercase" }}>Newly extractable ({introducedExt.length})</span>
                      </div>
                      {introducedExt.map((s, idx) => (
                        <div key={idx} style={{ padding: "5px 10px", marginBottom: 3, borderRadius: 4, backgroundColor: "rgba(239, 68, 68, 0.05)", border: `1px solid rgba(239, 68, 68, 0.12)`, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 10, color: colors.textMuted, flex: 1 }}>"{truncate(s.text, 80)}"</span>
                          <span style={{ fontSize: 9, color: colors.fail.text, flexShrink: 0 }}>{s.score.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Residual Risk Callout */}
            <div style={{
              borderRadius: 8,
              padding: "10px 16px",
              textAlign: "center",
              fontSize: 12,
              fontWeight: 500,
              backgroundColor: hasResidualCritical ? colors.fail.bg : hasResidualHigh ? colors.warn.bg : colors.pass.bg,
              color: hasResidualCritical ? colors.fail.text : hasResidualHigh ? colors.warn.text : colors.pass.text,
              border: `1px solid ${hasResidualCritical ? colors.fail.border : hasResidualHigh ? colors.warn.border : colors.pass.border}`,
            }}>
              {hasResidualCritical
                ? "Residual Critical-severity findings remain. Further revision recommended before filing."
                : hasResidualHigh
                  ? "No critical findings persist. Residual high-severity findings remain for review."
                  : "No high or critical-severity findings persist."}
            </div>
          </div>
        );
      })()}
    </div>
  );
}
