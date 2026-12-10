// @ts-nocheck
"use client";

import React, { useState } from "react";
import { lightColors, type ThemeColors, getSeverityColors } from "@/lib/ui/theme";
import type { ExecEvaluation } from "@/lib/engine/types";

let colors: ThemeColors = lightColors;
let severityColors = getSeverityColors(lightColors);

export function setColors(c: ThemeColors) {
  colors = c;
  severityColors = getSeverityColors(c);
}

export function DocumentTypeIndicator({ calibrated }: { calibrated: NonNullable<ExecEvaluation["calibrated"]> }) {
  const docTypeLabels: Record<string, string> = {
    regulatory_filing: "Regulatory Filing", earnings_communication: "Earnings Communication",
    board_communication: "Board Communication", investor_update: "Investor Update",
    client_memo: "Client Memo", internal_policy: "Internal Policy", legal_brief: "Legal Brief",
    compliance: "Compliance", press_release: "Press Release", marketing_copy: "Marketing Copy",
    general_other: "General / Other",
  };
  const label = docTypeLabels[calibrated.documentType] || calibrated.documentType;
  const meta = calibrated.metadata;
  return (
    <div suppressHydrationWarning style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "8px 14px", backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 8 }}>
      <span style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Profile</span>
      <span style={{ fontSize: 12, fontWeight: 500, color: colors.text }}>{label}</span>
      <span style={{ fontSize: 10, color: colors.textDim }}>|</span>
      <span style={{ fontSize: 10, color: colors.textDim }}>{meta.totalFlags} flags</span>
      {meta.totalSuppressed > 0 && <span style={{ fontSize: 10, color: colors.textDim }}>{meta.totalSuppressed} suppressed</span>}
    </div>
  );
}

export function CompositeBreakdown({ calibrated }: { calibrated: NonNullable<ExecEvaluation["calibrated"]> }) {
  const channels = [
    { label: "Structural", value: calibrated.structural, weight: "40%" },
    { label: "Evidence", value: calibrated.evidence, weight: "40%" },
    { label: "Exposure", value: calibrated.exposure, weight: "20%" },
  ];
  const getColor = (val: number) => val >= 75 ? colors.pass.text : val >= 50 ? colors.warn.text : colors.fail.text;
  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
      <div style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 16 }}>Calibrated Score Breakdown</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 8, marginBottom: 20 }}>
        <span style={{ fontSize: 32, fontWeight: 300, color: getColor(calibrated.composite), lineHeight: 1 }}>{calibrated.composite}</span>
        <span style={{ fontSize: 13, color: colors.textDim, marginBottom: 2 }}>/ 100 composite</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        {channels.map(ch => (
          <div key={ch.label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 11, color: colors.textDim }}>{ch.label}</span>
              <span style={{ fontSize: 9, color: colors.textDim }}>{ch.weight}</span>
            </div>
            <div style={{ fontSize: 20, fontWeight: 500, color: getColor(ch.value), fontFamily: "'SF Mono', Monaco, monospace" }}>{ch.value}</div>
            <div style={{ height: 4, backgroundColor: colors.border, borderRadius: 2, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${ch.value}%`, backgroundColor: getColor(ch.value), transition: "width 0.5s ease" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FailGateAlert({ failGate }: { failGate: NonNullable<ExecEvaluation["calibrated"]>["failGate"] }) {
  if (!failGate) return null;
  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.fail.bg, border: `1px solid ${colors.critical.border}`, borderRadius: 12, padding: 20, borderLeft: `4px solid ${colors.critical.text}` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
        <span style={{ padding: "3px 10px", fontSize: 10, fontWeight: 600, borderRadius: 4, backgroundColor: colors.critical.bg, color: colors.critical.text, border: `1px solid ${colors.critical.border}`, textTransform: "uppercase", letterSpacing: "0.05em" }}>Fail Gate Triggered</span>
        <span style={{ fontSize: 12, fontWeight: 500, color: colors.text }}>{failGate.gateName}</span>
      </div>
      <p style={{ fontSize: 12, color: colors.textMuted, lineHeight: 1.6, margin: 0 }}>{failGate.explanation}</p>
      <div style={{ marginTop: 10, fontSize: 10, color: colors.textDim, fontFamily: "'SF Mono', Monaco, monospace" }}>{failGate.gateId}</div>
    </div>
  );
}

export function HeadlineRiskPanel({ headlineRisk }: { headlineRisk: NonNullable<ExecEvaluation["calibrated"]>["headlineRisk"] }) {
  if (!headlineRisk || headlineRisk.flaggedSentences.length === 0) return null;
  const [expanded, setExpanded] = useState(false);
  const displaySentences = expanded ? headlineRisk.flaggedSentences : headlineRisk.flaggedSentences.slice(0, 3);
  const getRiskStyle = (severity: string) => severity === "CRITICAL" || severity === "HIGH" ? colors.high : severity === "MED" ? colors.medium : colors.low;
  const getColor = (val: number) => val >= 75 ? colors.pass.text : val >= 50 ? colors.warn.text : colors.fail.text;

  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>Headline Risk — Quotability Analysis</span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: getColor(headlineRisk.score), fontFamily: "'SF Mono', Monaco, monospace" }}>{headlineRisk.score}</span>
          <span style={{ fontSize: 11, color: colors.textDim }}>{headlineRisk.flaggedSentences.length} flagged</span>
        </div>
      </div>
      <p style={{ fontSize: 11, color: colors.textDim, marginBottom: 16, lineHeight: 1.5, fontStyle: "italic" }}>These statements could be quoted out of context and create headline or reputational risk. This is an advisory channel and does not affect the composite score.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {displaySentences.map((s, idx) => {
          const risk = getRiskStyle(s.severity);
          return (
            <div key={idx} style={{ backgroundColor: colors.bg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, padding: 12, borderLeft: `3px solid ${risk.border}` }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
                <p style={{ fontSize: 12, color: colors.text, margin: 0, lineHeight: 1.55, flex: 1 }}>"{s.text}"</p>
                <span style={{ padding: "2px 8px", fontSize: 10, fontWeight: 500, borderRadius: 4, backgroundColor: risk.bg, color: risk.text, border: `1px solid ${risk.border}`, whiteSpace: "nowrap" }}>{s.severity}</span>
              </div>
              <p style={{ fontSize: 10, color: colors.textDim, margin: 0, lineHeight: 1.4, fontStyle: "italic" }}>{s.explanation}</p>
            </div>
          );
        })}
      </div>
      {headlineRisk.flaggedSentences.length > 3 && (
        <button onClick={() => setExpanded(!expanded)} style={{ marginTop: 12, padding: "6px 12px", fontSize: 11, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 4, cursor: "pointer" }}>
          {expanded ? "Show top 3" : `Show all ${headlineRisk.flaggedSentences.length} flagged`}
        </button>
      )}
    </div>
  );
}