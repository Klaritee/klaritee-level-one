// @ts-nocheck
"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { darkColors, type ThemeColors, getSeverityColors } from "@/lib/ui/theme";
import type { ExecEvaluation } from "@/lib/engine/types";
import { type RichSegment, getRepairSuggestions, cleanEvidenceForDisplay } from "../lib/evaluationState";

let colors: ThemeColors = darkColors;
let severityColors = getSeverityColors(darkColors);

export function setColors(c: ThemeColors) {
  colors = c;
  severityColors = getSeverityColors(c);
}

export function FlagSpan({ segment }: { segment: RichSegment }) {
  const [open, setOpen] = useState(false);
  const spanRef = useRef<HTMLSpanElement>(null);
  const [tooltipStyle, setTooltipStyle] = useState<React.CSSProperties>({});

  // Compute fixed position when opening tooltip
  useEffect(() => {
    if (open && spanRef.current) {
      const rect = spanRef.current.getBoundingClientRect();
      const tooltipWidth = 340;
      // Try to position above; if near top of viewport, position below
      const showBelow = rect.top < 220;
      let left = rect.left + rect.width / 2 - tooltipWidth / 2;
      // Keep tooltip within viewport horizontally
      if (left < 8) left = 8;
      if (left + tooltipWidth > window.innerWidth - 8) left = window.innerWidth - tooltipWidth - 8;

      setTooltipStyle({
        position: "fixed" as const,
        top: showBelow ? rect.bottom + 8 : undefined,
        bottom: showBelow ? undefined : window.innerHeight - rect.top + 8,
        left,
        width: tooltipWidth,
        zIndex: 99999,
      });
    }
  }, [open]);

  if (!segment.highlighted || !segment.spans?.length) {
    return <span>{segment.text}</span>;
  }
  const topSeverity = segment.spans[0].severity;
  const sc = severityColors[topSeverity] || severityColors.LOW;
  const uniqueCodes = [...new Set(segment.spans.map(s => s.code))];

  return (
    <span
      suppressHydrationWarning
      ref={spanRef}
      style={{ position: "relative", display: "inline", backgroundColor: sc.bg, borderRadius: 2, padding: "2px 1px", borderBottom: `2px solid ${sc.border}`, cursor: "pointer" }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onClick={() => setOpen(!open)}
    >
      {segment.text}
      {open && (
        <span
          style={{
            ...tooltipStyle,
            backgroundColor: colors.tooltipBg, border: `1px solid ${sc.border}`, borderRadius: 8,
            padding: 14, minWidth: 280, maxWidth: 380,
            boxShadow: colors.tooltipShadow, pointerEvents: "auto",
            fontFamily: "'Inter', -apple-system, sans-serif",
          }}
          onClick={(e) => e.stopPropagation()}
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
        >
          {segment.spans.slice(0, 3).map((s, si) => {
            const sColor = severityColors[s.severity] || severityColors.LOW;
            return (
              <span key={si} style={{ display: "block", marginBottom: si < segment.spans!.length - 1 ? 12 : 0, paddingBottom: si < segment.spans!.length - 1 ? 12 : 0, borderBottom: si < segment.spans!.length - 1 ? `1px solid ${colors.borderLight}` : "none" }}>
                <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 11, fontWeight: 600, color: colors.text, wordBreak: "break-word" }}>{s.userLabel || s.code}</span>
                  <span style={{ padding: "2px 7px", fontSize: 9, fontWeight: 600, borderRadius: 3, backgroundColor: sColor.bg, color: sColor.text, border: `1px solid ${sColor.border}`, whiteSpace: "nowrap", flexShrink: 0 }}>{s.severity} • {s.severityRaw.toFixed(2)}</span>
                </span>
                <span style={{ display: "block", fontSize: 11, color: colors.textMuted, lineHeight: 1.5, marginBottom: 8 }}>{s.why}</span>
                <span style={{ display: "block", fontSize: 10, color: colors.textDim, lineHeight: 1.4, fontStyle: "italic" }}>
                  Repair: {getRepairSuggestions([{ code: s.code, severity: s.severity, severity_raw: s.severityRaw, why: s.why, evidence: [], tags: s.tags }], "EXEC")[0]?.description || "Review and qualify this claim."}
                </span>
              </span>
            );
          })}
          {uniqueCodes.length > 3 && (
            <span style={{ display: "block", fontSize: 10, color: colors.textDim, marginTop: 8 }}>+{uniqueCodes.length - 3} more reason codes</span>
          )}
        </span>
      )}
    </span>
  );
}

export function VerdictBadge({ verdict }: { verdict: "PASS" | "WARN" | "FAIL" }) {
  const style = { PASS: colors.pass, WARN: colors.warn, FAIL: colors.fail }[verdict];
  const label = { PASS: "Stability Pass", WARN: "Review Recommended", FAIL: "Stability Warning" }[verdict];
  return <span suppressHydrationWarning style={{ display: "inline-block", padding: "4px 10px", fontSize: 11, fontWeight: 500, borderRadius: 4, backgroundColor: style.bg, color: style.text, border: `1px solid ${style.border}` }}>{label}</span>;
}

export function ScoreCard({ label, value, bullets, isExposure = false }: { label: string; value: number; bullets: string[]; isExposure?: boolean }) {
  const getBarColor = (val: number, exposure: boolean) => exposure ? (val >= 70 ? colors.fail.text : val >= 50 ? colors.high.text : colors.pass.text) : (val >= 70 ? colors.pass.text : val >= 50 ? colors.warn.text : colors.fail.text);
  const getValueColor = (val: number, exposure: boolean) => exposure ? (val >= 70 ? colors.high.text : colors.textMuted) : (val < 50 ? colors.fail.text : colors.textMuted);
  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16 }}>
      <div style={{ marginBottom: 12 }}><span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span></div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
        <span style={{ fontSize: 28, fontWeight: 300 }}>{value}</span>
        <span style={{ fontSize: 13, color: colors.textDim }}>/ 100</span>
        <span style={{ fontSize: 11, color: getValueColor(value, isExposure), marginLeft: "auto" }}>{value}%</span>
      </div>
      <div style={{ marginTop: 12, height: 6, backgroundColor: colors.border, borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${value}%`, backgroundColor: getBarColor(value, isExposure), transition: "width 0.5s ease" }} />
      </div>
      <ul style={{ marginTop: 12, padding: 0, listStyle: "none" }}>
        {bullets.map((bullet, idx) => <li key={idx} style={{ fontSize: 11, color: colors.textDim, display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 4 }}><span>•</span><span>{bullet}</span></li>)}
      </ul>
    </div>
  );
}

export function CompareScoreCard({ label, verdict, composite, structural, evidence, exposure, compareComposite, compareStructural, compareEvidence, compareExposure, reasons, lens }: { label: string; verdict: "PASS" | "WARN" | "FAIL"; composite: number; structural: number; evidence: number; exposure: number; compareComposite?: number | null; compareStructural?: number | null; compareEvidence?: number | null; compareExposure?: number | null; reasons: ExecEvaluation["reasons"]; lens: "EXEC" | "COMPLIANCE" | "CONTRACT" }) {
  const verdictStyle = { PASS: colors.pass, WARN: colors.warn, FAIL: colors.fail }[verdict];
  const diff = compareComposite != null ? composite - compareComposite : null;

  const DimensionDelta = ({ label: dimLabel, value, compareValue, isExposure = false }: { label: string; value: number; compareValue?: number | null; isExposure?: boolean }) => {
    const d = compareValue != null ? value - compareValue : null;
    // For exposure, lower is better, so invert the color logic
    const isImproved = isExposure ? (d !== null && d < 0) : (d !== null && d > 0);
    const isWorsened = isExposure ? (d !== null && d > 0) : (d !== null && d < 0);
    return (
      <div>
        <div style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase" }}>{dimLabel}</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span style={{ fontSize: 18, fontWeight: 500 }}>{value}</span>
          {d !== null && d !== 0 && (
            <span style={{ fontSize: 11, fontWeight: 500, color: isImproved ? colors.pass.text : isWorsened ? colors.fail.text : colors.textDim }}>
              {isExposure ? (d < 0 ? "▼" : "▲") : (d > 0 ? "▲" : "▼")} {d > 0 ? "+" : ""}{d}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20, borderTop: `3px solid ${verdictStyle.text}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 8 }}>
        <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
        <VerdictBadge verdict={verdict} />
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <span className="compare-score" style={{ fontWeight: 300 }}>{composite}</span>
        {diff !== null && <span style={{ fontSize: 14, color: diff > 0 ? colors.pass.text : diff < 0 ? colors.fail.text : colors.textDim, marginBottom: 8 }}>{diff > 0 ? "+" : ""}{diff} pts</span>}
      </div>
      <div style={{ marginTop: 16, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        <DimensionDelta label="Structural" value={structural} compareValue={compareStructural} />
        <DimensionDelta label="Evidence" value={evidence} compareValue={compareEvidence} />
        <DimensionDelta label="Exposure" value={exposure} compareValue={compareExposure} isExposure />
      </div>
      <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${colors.border}` }}>
        <div style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase", marginBottom: 8 }}>Reason Codes ({reasons.length})</div>
        {reasons.slice(0, 3).map((r, idx) => <div key={idx} style={{ fontSize: 11, color: colors.textMuted, marginBottom: 4, wordBreak: "break-word" }}>• {r.code}</div>)}
        {reasons.length === 0 && <div style={{ fontSize: 11, color: colors.textDim }}>No issues detected</div>}
      </div>
    </div>
  );
}

export function ExtractabilityPanel({ extractability }: { extractability: NonNullable<ExecEvaluation["extractions"]>["extractability"] }) {
  if (!extractability || !extractability.sentences || extractability.sentences.length === 0) return null;
  const [expanded, setExpanded] = useState(false);

  const { sentences, stats } = extractability;
  const highRisk = sentences.filter(s => s.score >= 0.65);
  const medRisk = sentences.filter(s => s.score >= 0.45 && s.score < 0.65);
  const displaySentences = expanded ? sentences.filter(s => s.score >= 0.35) : sentences.filter(s => s.score >= 0.45).slice(0, 3);

  const getRiskStyle = (score: number) => {
    if (score >= 0.65) return { label: "HIGH", ...colors.high };
    if (score >= 0.45) return { label: "MED", ...colors.medium };
    return { label: "LOW", ...colors.low };
  };

  // Factor labels for tooltip-style display
  const getFactorSummary = (factors: typeof sentences[0]["factors"]) => {
    const parts: string[] = [];
    if (factors.certainty > 0) parts.push(`+certainty`);
    if (factors.superlative > 0) parts.push(`+superlative`);
    if (factors.specificity > 0) parts.push(`+specificity`);
    if (factors.brevity > 0) parts.push(`+brevity`);
    if (factors.hedge < 0) parts.push(`−hedge`);
    if (factors.conditional < 0) parts.push(`−conditional`);
    if (factors.contextDependency < 0) parts.push(`−context-dep`);
    if (factors.attribution < 0) parts.push(`−attributed`);
    return parts;
  };

  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Extractability Assessment — Quotability Risk</span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {stats.highRiskCount > 0 && (
            <span style={{ padding: "2px 8px", fontSize: 10, borderRadius: 4, backgroundColor: colors.high.bg, color: colors.high.text, border: `1px solid ${colors.high.border}` }}>
              {stats.highRiskCount} high-risk
            </span>
          )}
          <span style={{ fontSize: 11, color: colors.textDim }}>{stats.totalSentences} sentences</span>
        </div>
      </div>
      <p style={{ fontSize: 11, color: colors.textDim, marginBottom: 18, lineHeight: 1.5, fontStyle: "italic" }}>
        The following statements retain strong standalone meaning when isolated from surrounding context. High-risk sentences may be selectively quoted, creating headline distortion or misrepresentation risk.
      </p>

      {/* Summary pills */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 4, border: `1px solid ${colors.borderLight}`, backgroundColor: highRisk.length > 0 ? "rgba(153, 27, 27, 0.08)" : "transparent" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: colors.high.text }} />
          <span style={{ fontSize: 11, color: colors.textDim }}>High Extractability:</span>
          <span style={{ fontSize: 11, fontWeight: 500, color: highRisk.length > 0 ? colors.high.text : colors.textMuted }}>{highRisk.length}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 4, border: `1px solid ${colors.borderLight}` }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: colors.medium.text }} />
          <span style={{ fontSize: 11, color: colors.textDim }}>Moderate:</span>
          <span style={{ fontSize: 11, fontWeight: 500, color: colors.textMuted }}>{medRisk.length}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 4, border: `1px solid ${colors.borderLight}` }}>
          <span style={{ fontSize: 11, color: colors.textDim }}>Avg Score:</span>
          <span style={{ fontSize: 11, fontWeight: 500, color: colors.textMuted, fontFamily: "'SF Mono', Monaco, monospace" }}>{stats.avgScore.toFixed(2)}</span>
        </div>
      </div>

      {/* Sentence list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {displaySentences.map((s, idx) => {
          const risk = getRiskStyle(s.score);
          const factors = getFactorSummary(s.factors);
          return (
            <div key={idx} style={{ backgroundColor: colors.bg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, padding: 12, borderLeft: `3px solid ${risk.border}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
                <p style={{ fontSize: 12, color: colors.text, margin: 0, lineHeight: 1.55, flex: 1 }}>"{s.text}"</p>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4, flexShrink: 0 }}>
                  <span style={{ padding: "2px 8px", fontSize: 10, fontWeight: 500, borderRadius: 4, backgroundColor: risk.bg, color: risk.text, border: `1px solid ${risk.border}`, whiteSpace: "nowrap" }}>
                    {risk.label} • {s.score.toFixed(2)}
                  </span>
                </div>
              </div>
              <p style={{ fontSize: 10, color: colors.textDim, margin: 0, lineHeight: 1.4, fontStyle: "italic", marginBottom: 6 }}>{s.reason}</p>
              {factors.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                  {factors.map((f, fi) => (
                    <span key={fi} style={{ padding: "1px 6px", fontSize: 9, borderRadius: 3, backgroundColor: f.startsWith("+") ? "rgba(153, 27, 27, 0.10)" : "rgba(34, 197, 94, 0.08)", color: f.startsWith("+") ? colors.high.text : colors.pass.text, border: `1px solid ${f.startsWith("+") ? "rgba(153, 27, 27, 0.15)" : "rgba(21, 128, 61, 0.15)"}` }}>
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {sentences.filter(s => s.score >= 0.35).length > 3 && (
        <button onClick={() => setExpanded(!expanded)} style={{ marginTop: 12, padding: "6px 12px", fontSize: 11, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 4, cursor: "pointer" }}>
          {expanded ? "Show top 3 ↑" : `Show all ${sentences.filter(s => s.score >= 0.35).length} extractable ↓`}
        </button>
      )}
    </div>
  );
}

export function ReasonCard({ reason }: { reason: ExecEvaluation["reasons"][0] }) {
  const [expanded, setExpanded] = useState(false);
  const getSeverityStyle = (severity: string) => {
    if (severity === "CRITICAL") return colors.critical;
    if (severity === "HIGH") return colors.high;
    if (severity === "MED") return colors.medium;
    return colors.low;
  };
  const style = getSeverityStyle(reason.severity);
  const allEvidence = (reason.evidence || []).map(e => cleanEvidenceForDisplay(e)).join(' … ');
  const previewLength = 200;
  const needsExpand = allEvidence.length > previewLength;
  const displayEvidence = expanded ? allEvidence : (allEvidence.slice(0, previewLength).replace(/\s+\S*$/, '') + (needsExpand ? '…' : ''));

  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.bg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h4 style={{ fontSize: 13, fontWeight: 500, margin: 0, wordBreak: "break-word" }}>{reason.userLabel || reason.code}</h4>
          {reason.userLabel && <span style={{ fontSize: 10, color: colors.textDim, fontFamily: "'SF Mono', Monaco, monospace" }}>{reason.code}</span>}
          <p style={{ fontSize: 11, color: colors.textDim, marginTop: 4 }}>{reason.why}</p>
        </div>
        <span style={{ padding: "3px 8px", fontSize: 10, fontWeight: 500, borderRadius: 4, backgroundColor: style.bg, color: style.text, border: `1px solid ${style.border}`, whiteSpace: "nowrap", flexShrink: 0 }}>{reason.severity} • {reason.severity_raw.toFixed(2)}</span>
      </div>
      {reason.evidence?.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ backgroundColor: colors.evidenceBg, borderRadius: 4, padding: 12, borderLeft: `2px solid ${colors.border}` }}>
            <p style={{ fontSize: 11, color: colors.textMuted, fontFamily: "'SF Mono', Monaco, monospace", lineHeight: 1.6, margin: 0, wordBreak: "break-word" }}>{displayEvidence}</p>
          </div>
          {needsExpand && <button onClick={() => setExpanded(!expanded)} style={{ marginTop: 8, padding: "4px 8px", fontSize: 10, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 4, cursor: "pointer" }}>{expanded ? "Show less ↑" : "Show more ↓"}</button>}
        </div>
      )}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 12 }}>
        {reason.tags?.map((tag, idx) => <span key={idx} style={{ padding: "3px 8px", fontSize: 10, backgroundColor: colors.border, color: colors.textDim, borderRadius: 4, border: `1px solid ${colors.borderLight}` }}>{tag}</span>)}
      </div>
    </div>
  );
}

export function RepairCard({ repair }: { repair: { title: string; effort: "low" | "medium" | "high"; description: string; impact: string } }) {
  const effortStyle = { low: colors.effortLow, medium: colors.effortMedium, high: colors.effortHigh }[repair.effort];
  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.bg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 8, flexWrap: "wrap" }}>
        <h4 style={{ fontSize: 13, fontWeight: 500, margin: 0, flex: 1, minWidth: 0 }}>{repair.title}</h4>
        <span style={{ padding: "3px 8px", fontSize: 10, fontWeight: 500, borderRadius: 4, backgroundColor: effortStyle.bg, color: effortStyle.text, whiteSpace: "nowrap", flexShrink: 0 }}>{repair.effort}</span>
      </div>
      <p style={{ fontSize: 11, color: colors.textDim, lineHeight: 1.5, marginTop: 8 }}>{repair.description}</p>
      <p style={{ fontSize: 11, color: colors.textDim, fontStyle: "italic", marginTop: 8 }}>Impact: {repair.impact}</p>
    </div>
  );
}
