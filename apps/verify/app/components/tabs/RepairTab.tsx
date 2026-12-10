// @ts-nocheck
"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import { RadialGauge } from "../EvalComponents";
import { RepairCard } from "../ResultCards";
import { colors, getRepairSuggestions } from "../../lib/evaluationState";

interface RepairTabProps {
  result: ExecEvaluation;
  text: string;
  repairedText: string;
  compositeScore: number | null;
  lens: "EXEC" | "COMPLIANCE" | "CONTRACT";
  appliedRepairs: Map<number, { oldText: string; newText: string; reasonCode: string; source: string; occurrenceId?: string }>;
  expandedRepairCard: number | null;
  setExpandedRepairCard: (v: number | null) => void;
  repairOptions: string[];
  loadingRepairOptions: boolean;
  manualEditText: string;
  setManualEditText: (v: string) => void;
  repairError: string | null;
  setRepairError: (v: string | null) => void;
  reScoring: boolean;
  scoreHistory: Array<{ label: string; composite: number; timestamp: number }>;
  repairSort: 'high-low' | 'low-high';
  setRepairSort: (v: 'high-low' | 'low-high') => void;
  repairFilter: 'all' | 'high' | 'medium' | 'low';
  setRepairFilter: (v: 'all' | 'high' | 'medium' | 'low') => void;
  repairDocRef: React.RefObject<HTMLDivElement | null>;
  severityOrder: Record<string, number>;
  getEvidenceSentence: (reason: ExecEvaluation["reasons"][0]) => string;
  formatReasonCodeName: (code: string) => string;
  generateRepairOptions: (reasonIndex: number) => void;
  applyRepair: (reasonIndex: number, newText: string, source: "llm" | "manual") => void;
  reScoreDocument: () => void;
}

export default function RepairTab({
  result, text, repairedText, compositeScore, lens,
  appliedRepairs, expandedRepairCard, setExpandedRepairCard,
  repairOptions, loadingRepairOptions, manualEditText, setManualEditText,
  repairError, setRepairError, reScoring, scoreHistory,
  repairSort, setRepairSort, repairFilter, setRepairFilter,
  repairDocRef, severityOrder, getEvidenceSentence, formatReasonCodeName,
  generateRepairOptions, applyRepair, reScoreDocument,
}: RepairTabProps) {
  return (
    <div suppressHydrationWarning style={{ display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Top Bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 10, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: colors.text }}>Repair Mode</span>
          <span style={{ fontSize: 11, color: colors.textDim }}>
            {appliedRepairs.size} of {result.reasons.filter(r => r.severity === "CRITICAL" || r.severity === "HIGH").length} repairs applied
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {appliedRepairs.size > 0 && (
            <button onClick={reScoreDocument} disabled={reScoring}
              style={{ padding: "6px 16px", fontSize: 12, fontWeight: 500, borderRadius: 6, border: "none", cursor: reScoring ? "not-allowed" : "pointer", backgroundColor: reScoring ? colors.borderLight : "#16a34a", color: reScoring ? colors.textDim : "#ffffff", transition: "all 0.2s ease" }}>
              {reScoring ? "Re-scoring..." : "Re-Score (" + appliedRepairs.size + " repairs)"}
            </button>
          )}
        </div>
      </div>

      {repairError && (
        <div style={{ padding: "10px 14px", borderRadius: 8, backgroundColor: colors.fail.bg, border: `1px solid ${colors.fail.border}`, fontSize: 12, color: colors.fail.text }}>
          {repairError}
          <button onClick={() => setRepairError(null)} style={{ marginLeft: 12, background: "none", border: "none", color: colors.fail.text, cursor: "pointer", fontSize: 11 }}>x</button>
        </div>
      )}

      {/* Three-Column Layout */}
      <div className="repair-grid">

        {/* LEFT: Document Preview */}
        <div ref={repairDocRef} style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 10, padding: 16, maxHeight: "70vh", overflowY: "auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Document Preview</span>
            <span style={{ fontSize: 10, color: colors.textDim }}>{(repairedText || "").length.toLocaleString()} chars</span>
          </div>
          <div style={{ fontSize: 12.5, lineHeight: 1.75, color: colors.textBody || colors.text, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {(() => {
              const displayText = repairedText || text;
              const highlights: Array<{ start: number; end: number; severity: string; repaired: boolean; reasonIndex: number }> = [];
              result.reasons.forEach((reason, idx) => {
                const firstOcc = reason.occurrences?.[0];
                const sentence = firstOcc?.text || getEvidenceSentence(reason);
                const isRepaired = appliedRepairs.has(idx);
                const searchText = isRepaired ? (appliedRepairs.get(idx)?.newText || sentence) : sentence;
                const start = displayText.indexOf(searchText);
                if (start !== -1) highlights.push({ start, end: start + searchText.length, severity: reason.severity, repaired: isRepaired, reasonIndex: idx });
              });
              highlights.sort((a, b) => a.start - b.start);
              if (highlights.length === 0) return displayText;
              const parts: React.ReactNode[] = [];
              let lastEnd = 0;
              highlights.forEach((h, i) => {
                if (h.start > lastEnd) parts.push(<span key={"t-"+i}>{displayText.slice(lastEnd, h.start)}</span>);
                const sevColor = h.repaired ? colors.pass : h.severity === "CRITICAL" ? colors.critical : h.severity === "HIGH" ? colors.high : colors.medium;
                parts.push(
                  <span key={"h-"+i} id={"repair-highlight-"+h.reasonIndex}
                    onClick={() => { if (!h.repaired) setExpandedRepairCard(h.reasonIndex); }}
                    style={{ backgroundColor: h.repaired ? "rgba(34, 197, 94, 0.08)" : sevColor.bg, borderBottom: `2px solid ${h.repaired ? colors.pass.text : sevColor.text}`, padding: "1px 2px", borderRadius: 2, cursor: h.repaired ? "default" : "pointer", transition: "background-color 0.2s ease" }}>
                    {displayText.slice(h.start, h.end)}
                    {h.repaired && <span style={{ fontSize: 10, marginLeft: 4, color: colors.pass.text }}>done</span>}
                  </span>
                );
                lastEnd = h.end;
              });
              if (lastEnd < displayText.length) parts.push(<span key="tail">{displayText.slice(lastEnd)}</span>);
              return parts;
            })()}
          </div>
        </div>

        {/* MIDDLE: Repair Panel — occurrence-first */}
        <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 10, padding: 16, maxHeight: "70vh", overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
            <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Findings to Repair</span>
            <span style={{ fontSize: 11, color: colors.textDim }}>{result.reasons.filter(r => r.severity === "CRITICAL" || r.severity === "HIGH").length} items</span>
          </div>

          {result.reasons
            .map((reason, originalIndex) => ({ reason, originalIndex }))
            .filter(({ reason }) => reason.severity === "CRITICAL" || reason.severity === "HIGH")
            .sort((a, b) => (severityOrder[a.reason.severity] || 9) - (severityOrder[b.reason.severity] || 9))
            .map(({ reason, originalIndex }) => {
              const isExpanded = expandedRepairCard === originalIndex;
              const isRepaired = appliedRepairs.has(originalIndex);
              const sevColor = reason.severity === "CRITICAL" ? colors.critical : colors.high;
              const firstOcc = reason.occurrences?.[0];

              if (!firstOcc) {
                return (
                  <div key={originalIndex} style={{ border: `1px solid ${colors.border}`, borderRadius: 8, padding: "10px 12px", opacity: 0.6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 9, fontWeight: 600, padding: "2px 6px", borderRadius: 3, backgroundColor: sevColor.bg, color: sevColor.text, border: `1px solid ${sevColor.border}` }}>
                        {reason.severity}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 500, color: colors.text }}>{formatReasonCodeName(reason.code)}</span>
                    </div>
                    <div style={{ fontSize: 11, color: colors.textDim, marginTop: 6, fontStyle: "italic" }}>
                      No automated repair suggestion available — manual review recommended.
                    </div>
                  </div>
                );
              }

              const flaggedText = isRepaired
                ? (appliedRepairs.get(originalIndex)?.newText || firstOcc.text)
                : (firstOcc.repair?.originalText || firstOcc.text);

              return (
                <div key={originalIndex} style={{ border: `1px solid ${isRepaired ? colors.pass.border : isExpanded ? sevColor.border : colors.border}`, borderRadius: 8, overflow: "hidden", backgroundColor: isRepaired ? "rgba(34, 197, 94, 0.03)" : isExpanded ? sevColor.bg : "transparent", transition: "all 0.2s ease" }}>
                  <button onClick={() => { if (isRepaired) return; setExpandedRepairCard(isExpanded ? null : originalIndex); setManualEditText(firstOcc.text); const el = document.getElementById("repair-highlight-"+originalIndex); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); }}
                    style={{ width: "100%", display: "flex", alignItems: "flex-start", gap: 8, padding: "10px 12px", border: "none", backgroundColor: "transparent", cursor: isRepaired ? "default" : "pointer", textAlign: "left" }}>
                    <span style={{ fontSize: 9, fontWeight: 600, padding: "2px 6px", borderRadius: 3, flexShrink: 0, marginTop: 1, backgroundColor: isRepaired ? colors.pass.bg : sevColor.bg, color: isRepaired ? colors.pass.text : sevColor.text, border: `1px solid ${isRepaired ? colors.pass.border : sevColor.border}` }}>
                      {isRepaired ? "FIXED" : reason.severity}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, color: colors.text, marginBottom: 2 }}>{formatReasonCodeName(reason.code)}</div>
                      <div style={{ fontSize: 11, color: colors.textDim, lineHeight: 1.4, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: isExpanded ? 999 : 2, WebkitBoxOrient: "vertical" }}>
                        {flaggedText}
                      </div>
                    </div>
                    {!isRepaired && <span style={{ fontSize: 10, color: colors.textDim, flexShrink: 0, transform: isExpanded ? "rotate(180deg)" : "rotate(0)", transition: "transform 0.2s" }}>&#9660;</span>}
                  </button>

                  {isExpanded && !isRepaired && (
                    <div style={{ padding: "0 12px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
                      <div style={{ fontSize: 11, color: colors.textMuted, padding: "8px 10px", backgroundColor: colors.bg, borderRadius: 6, lineHeight: 1.5 }}>
                        <strong style={{ color: colors.text }}>Issue:</strong> {reason.why}
                      </div>

                      {repairOptions.length === 0 && !loadingRepairOptions && (
                        <button onClick={() => generateRepairOptions(originalIndex)}
                          style={{ padding: "8px 14px", fontSize: 12, fontWeight: 500, borderRadius: 6, border: `1px solid ${colors.accentBlue || "#60a5fa"}`, backgroundColor: colors.accentBlueBg || "rgba(96, 165, 250, 0.05)", color: colors.accentBlue || "#60a5fa", cursor: "pointer", transition: "all 0.15s ease" }}>
                          Generate Repair Options
                        </button>
                      )}

                      {loadingRepairOptions && (
                        <div style={{ padding: "12px", textAlign: "center", fontSize: 12, color: colors.textDim }}>
                          <span style={{ display: "inline-block", animation: "spin 1s linear infinite" }}>&#8635;</span> Generating repair options...
                        </div>
                      )}

                      {repairOptions.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          <span style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Suggested Rewrites</span>
                          {repairOptions.map((option, optIdx) => (
                            <div key={optIdx} style={{ padding: "10px 12px", borderRadius: 6, border: `1px solid ${colors.borderLight}`, backgroundColor: colors.bg, display: "flex", flexDirection: "column", gap: 6 }}>
                              <div style={{ fontSize: 10, color: colors.textDim, fontWeight: 500 }}>{optIdx === 0 ? "Conservative" : optIdx === 1 ? "Moderate" : "Comprehensive"}</div>
                              <div style={{ fontSize: 12, color: colors.text, lineHeight: 1.5 }}>{option}</div>
                              <button onClick={() => applyRepair(originalIndex, option, "llm")}
                                style={{ alignSelf: "flex-end", padding: "4px 12px", fontSize: 11, fontWeight: 500, borderRadius: 4, border: "none", cursor: "pointer", backgroundColor: "#16a34a", color: "#ffffff" }}>
                                Apply This
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div style={{ borderTop: `1px solid ${colors.borderLight}`, paddingTop: 10 }}>
                        <span style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Or Edit Manually</span>
                        <textarea value={manualEditText} onChange={(e) => setManualEditText(e.target.value)} rows={3}
                          style={{ width: "100%", marginTop: 6, padding: "8px 10px", fontSize: 12, backgroundColor: colors.bg, border: `1px solid ${colors.border}`, borderRadius: 6, color: colors.text, resize: "vertical", outline: "none", lineHeight: 1.5, fontFamily: "inherit" }} />
                        <button onClick={() => applyRepair(originalIndex, manualEditText, "manual")}
                          disabled={!manualEditText.trim() || manualEditText.trim() === firstOcc.text.trim()}
                          style={{ marginTop: 6, padding: "5px 12px", fontSize: 11, fontWeight: 500, borderRadius: 4, border: `1px solid ${colors.border}`, backgroundColor: "transparent", color: colors.textMuted, cursor: (!manualEditText.trim() || manualEditText.trim() === firstOcc.text.trim()) ? "not-allowed" : "pointer", opacity: (!manualEditText.trim() || manualEditText.trim() === firstOcc.text.trim()) ? 0.5 : 1 }}>
                          Apply Manual Edit
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

          {result.reasons.filter(r => r.severity === "MED" || r.severity === "LOW").length > 0 && (
            <details style={{ marginTop: 8 }}>
              <summary style={{ fontSize: 11, color: colors.textDim, cursor: "pointer", padding: "6px 0" }}>
                Other findings ({result.reasons.filter(r => r.severity === "MED" || r.severity === "LOW").length})
              </summary>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
                {result.reasons.map((reason, originalIndex) => ({ reason, originalIndex })).filter(({ reason }) => reason.severity === "MED" || reason.severity === "LOW")
                  .map(({ reason, originalIndex }) => (
                    <div key={originalIndex} style={{ padding: "8px 10px", border: `1px solid ${colors.borderLight}`, borderRadius: 6, fontSize: 11 }}>
                      <span style={{ fontSize: 9, padding: "1px 5px", borderRadius: 3, backgroundColor: colors.low.bg, color: colors.low.text, marginRight: 6 }}>{reason.severity}</span>
                      <span style={{ color: colors.textDim }}>{formatReasonCodeName(reason.code)}</span>
                    </div>
                  ))}
              </div>
            </details>
          )}
        </div>

        {/* RIGHT: Score Panel */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 10, padding: 16, textAlign: "center", display: "none" }}>
            <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Composite Score</span>
            <div style={{ marginTop: 12 }}><RadialGauge score={compositeScore || 0} size={120} strokeWidth={8} /></div>
            {scoreHistory.length > 1 && (() => {
              const original = scoreHistory[0].composite;
              const current = scoreHistory[scoreHistory.length - 1].composite;
              const delta = current - original;
              return <div style={{ marginTop: 8 }}><span style={{ fontSize: 13, fontWeight: 600, color: delta > 0 ? colors.pass.text : delta < 0 ? colors.fail.text : colors.textDim }}>{original + " > " + current + " (" + (delta > 0 ? "+" : "") + delta + ")"}</span></div>;
            })()}
          </div>

          {scoreHistory.length > 1 && (
            <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 10, padding: 16 }}>
              <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 12 }}>Score Trend</span>
              <div style={{ fontSize: 11, color: colors.textDim }}>
                {scoreHistory.map((s, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0", borderBottom: i < scoreHistory.length - 1 ? `1px solid ${colors.borderLight}` : "none" }}>
                    <span>{s.label}</span>
                    <span style={{ fontWeight: 500, color: i > 0 && s.composite > scoreHistory[i-1].composite ? colors.pass.text : i > 0 && s.composite < scoreHistory[i-1].composite ? colors.fail.text : colors.text }}>{s.composite}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 10, padding: 16, display: "none" }}>
            <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 10 }}>Severity Counts</span>
            {(["CRITICAL", "HIGH", "MED", "LOW"] as const).map((sev) => {
              const count = result.reasons.filter(r => r.severity === sev).length;
              const repairedCount = result.reasons.filter((r, i) => r.severity === sev && appliedRepairs.has(i)).length;
              const sc = sev === "CRITICAL" ? colors.critical : sev === "HIGH" ? colors.high : sev === "MED" ? colors.medium : colors.low;
              return <div key={sev} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0", fontSize: 12 }}>
                <span style={{ color: sc.text }}>{sev}</span>
                <span style={{ color: colors.textDim }}>{repairedCount > 0 && <span style={{ color: colors.pass.text, marginRight: 4 }}>{"-" + repairedCount}</span>}{count}</span>
              </div>;
            })}
          </div>

          {appliedRepairs.size > 0 && (
            <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 10, padding: 16 }}>
              <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 10 }}>Applied Repairs</span>
              {Array.from(appliedRepairs.entries()).map(([idx, repair]) => (
                <div key={idx} style={{ fontSize: 11, color: colors.textDim, padding: "4px 0", borderBottom: `1px solid ${colors.borderLight}` }}>
                  <span style={{ color: colors.pass.text }}>Done</span>{" "}
                  {formatReasonCodeName(repair.reasonCode)}
                  <span style={{ fontSize: 9, color: colors.textDim, marginLeft: 4 }}>{"(" + (repair.source === "llm" ? "AI" : "Manual") + ")"}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* General Repair Guidance */}
      <div style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>General Repair Guidance</span>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button onClick={() => setRepairSort(repairSort === 'high-low' ? 'low-high' : 'high-low')}
              style={{ padding: "4px 10px", fontSize: 10, borderRadius: 4, cursor: "pointer", border: `1px solid ${colors.border}`, backgroundColor: "transparent", color: colors.textDim }}>
              {repairSort === 'high-low' ? 'High to Low' : 'Low to High'}
            </button>
            <select value={repairFilter} onChange={(e) => setRepairFilter(e.target.value as any)}
              style={{ padding: "4px 10px", fontSize: 10, borderRadius: 4, border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textDim, outline: "none", cursor: "pointer" }}>
              <option value="all">All</option>
              <option value="high">High Effort</option>
              <option value="medium">Medium Effort</option>
              <option value="low">Low Effort</option>
            </select>
          </div>
        </div>
        <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {(() => {
            const effortOrder: Record<string, number> = { high: 0, medium: 1, low: 2 };
            let repairs = getRepairSuggestions(result.reasons, lens);
            if (repairFilter !== 'all') repairs = repairs.filter(r => r.effort === repairFilter);
            repairs.sort((a, b) => repairSort === 'high-low' ? effortOrder[a.effort] - effortOrder[b.effort] : effortOrder[b.effort] - effortOrder[a.effort]);
            return repairs.length > 0 ? repairs.map((repair, idx) => <RepairCard key={idx} repair={repair} />) : <p style={{ fontSize: 12, color: colors.textDim }}>No repairs match this filter.</p>;
          })()}
        </div>
      </div>
    </div>
  );
}