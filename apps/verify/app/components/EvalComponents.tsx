// @ts-nocheck
"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { lightColors, type ThemeColors, getSeverityColors, getVerdictTints } from "@/lib/ui/theme";
import type { ExecEvaluation } from "@/lib/engine/types";
import type { NamedClaim, MethodologyGap, InternalEvidenceClaim, DecisionSupportLink } from "@/lib/extraction/types";
import type { ExecutiveConsumerViewModel, ExecutiveOccurrenceView, ExecutiveBucketGroupView } from "@/app/lib/consumer/executiveViewModel";
import { BUCKET_DISPLAY } from "@/app/lib/consumer/executiveViewModel";
import { cleanEvidenceForDisplay, PLAIN_ENGLISH, generateVerdictSentence, verificationColor, verificationLabel, riskLabel } from "../lib/evaluationState";
import { ReasonCard, VerdictBadge } from "./ResultCards";

let colors: ThemeColors = lightColors;
let severityColors = getSeverityColors(lightColors);

export function setColors(c: ThemeColors) {
  colors = c;
  severityColors = getSeverityColors(c);
}

export function ActionsNextSteps({ reasons, verdict, checkedSet, onToggle }: { reasons: ExecEvaluation["reasons"]; verdict: "PASS" | "WARN" | "FAIL"; checkedSet?: Set<number>; onToggle?: (idx: number) => void }) {
  const [expanded, setExpanded] = React.useState(true);
  
  const actions: Array<{ priority: "immediate" | "before_filing" | "recommended"; action: string }> = [];

  const critCount = reasons.filter(r => r.severity === "CRITICAL").length;
  const highCount = reasons.filter(r => r.severity === "HIGH").length;
  const hasEvidence = reasons.some(r => r.tags.includes("evidence"));
  const hasCredibility = reasons.some(r => r.tags.includes("credibility"));
  const hasManipulation = reasons.some(r => r.tags.includes("manipulation"));
  const hasDecision = reasons.some(r => r.tags.includes("decision"));
  const hasLogic = reasons.some(r => r.tags.includes("logic") || r.tags.includes("fallacy"));
  const hasContradiction = reasons.some(r => r.code === "EXEC_INTERNAL_CONTRADICTION");

  if (verdict === "FAIL") actions.push({ priority: "immediate", action: "Do not distribute or file this document in its current state" });
  if (critCount > 0) actions.push({ priority: "immediate", action: `Address ${critCount} critical finding${critCount > 1 ? "s" : ""} before any external review` });
  if (hasContradiction) actions.push({ priority: "immediate", action: "Resolve internal contradictions — these will be identified immediately by any reviewer" });
  if (hasEvidence) actions.push({ priority: "before_filing", action: "Locate and attach source documentation for all unattributed claims" });
  if (hasCredibility) actions.push({ priority: "before_filing", action: "Replace vague attributions with specific, verifiable citations" });
  if (hasDecision) actions.push({ priority: "before_filing", action: "Verify that all financial figures and ROI projections have documented methodology" });
  if (hasManipulation) actions.push({ priority: "before_filing", action: "Review flagged urgency and emotional language — reframe with objective justification" });
  if (hasLogic) actions.push({ priority: "recommended", action: "Restructure arguments flagged for logical fallacies to strengthen analytical defensibility" });
  if (highCount > 2) actions.push({ priority: "recommended", action: "Consider a secondary review from legal or compliance before distribution" });
  if (verdict === "WARN" || verdict === "PASS") actions.push({ priority: "recommended", action: "Run a comparison after edits to verify score improvement and track revision history" });

  if (actions.length === 0) return null;

  const priorityConfig = {
    immediate: { label: "Immediate", color: colors.fail.text, bg: colors.fail.bg, icon: "🔴" },
    before_filing: { label: "Before Filing", color: colors.high.text, bg: colors.high.bg, icon: "🟠" },
    recommended: { label: "Recommended", color: colors.medium.text, bg: colors.medium.bg, icon: "🟡" },
  };

  return (
    <Card>
      <button onClick={() => setExpanded(!expanded)} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
        <SectionHeader label={`Actions & Next Steps (${actions.length})`} />
        <span style={{ fontSize: 12, color: colors.textDim, transition: "transform 0.2s ease", transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }}>▼</span>
      </button>
      {expanded && (
        <div style={{ marginTop: 14, display: "flex", flexDirection: "column", gap: 8 }}>
          {actions.map((item, idx) => {
            const pc = priorityConfig[item.priority];
            return (
              <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px", backgroundColor: checkedSet?.has(idx) ? "rgba(21, 128, 61, 0.08)" : colors.bg, border: `1px solid ${checkedSet?.has(idx) ? "rgba(21, 128, 61, 0.15)" : colors.borderLight}`, borderRadius: 6, opacity: checkedSet?.has(idx) ? 0.6 : 1, transition: "all 0.2s ease" }}>
                <button onClick={() => onToggle?.(idx)} style={{ width: 18, height: 18, borderRadius: 4, border: `1.5px solid ${checkedSet?.has(idx) ? "#166534" : colors.border}`, backgroundColor: checkedSet?.has(idx) ? "rgba(21, 128, 61, 0.15)" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1, padding: 0 }}>{checkedSet?.has(idx) ? <span style={{ fontSize: 10, color: "#166534" }}>✓</span> : null}</button>
                <span style={{ fontSize: 12, flexShrink: 0, marginTop: 1 }}>{pc.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ fontSize: 12, color: colors.text, lineHeight: 1.5, textDecoration: checkedSet?.has(idx) ? "line-through" : "none" }}>{item.action}</span>
                </div>
                <span style={{ fontSize: 9, padding: "2px 6px", borderRadius: 3, backgroundColor: pc.bg, color: pc.color, whiteSpace: "nowrap", flexShrink: 0, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.03em" }}>{pc.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

type ActionBucket = "fix_before_filing" | "review_and_decide" | "noted";

function bucketFinding(reason: ExecEvaluation["reasons"][0]): ActionBucket {
  if (reason.severity === "CRITICAL") return "fix_before_filing";
  if (reason.severity === "HIGH") {
    const hasRepair = PLAIN_ENGLISH[reason.code]?.repair?.length > 0;
    return hasRepair ? "fix_before_filing" : "review_and_decide";
  }
  if (reason.severity === "MED") return "review_and_decide";
  return "noted";
}

function groupIntoBuckets(reasons: ExecEvaluation["reasons"]) {
  const buckets: Record<ActionBucket, ExecEvaluation["reasons"]> = {
    fix_before_filing: [],
    review_and_decide: [],
    noted: [],
  };
  for (const r of reasons) {
    buckets[bucketFinding(r)].push(r);
  }
  return buckets;
}

let VERDICT_TINTS = getVerdictTints(false);

function getVerdictTint(composite: number) {
  if (composite < 40) return VERDICT_TINTS.critical;
  if (composite < 60) return VERDICT_TINTS.high;
  if (composite < 80) return VERDICT_TINTS.moderate;
  return VERDICT_TINTS.clean;
}

export function RadialGauge({ score, size = 160, strokeWidth = 10 }: { score: number; size?: number; strokeWidth?: number }) {
  const tint = getVerdictTint(score);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, score)) / 100;
  const dashOffset = circumference * (1 - progress);
  const center = size / 2;

  return (
    <div suppressHydrationWarning style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={center} cy={center} r={radius} fill="none" stroke={tint.gaugeBg} strokeWidth={strokeWidth} />
        <circle cx={center} cy={center} r={radius} fill="none" stroke={tint.gauge} strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={dashOffset} strokeLinecap="round" style={{ transition: "stroke-dashoffset 1s ease-out, stroke 0.5s ease" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: size * 0.3, fontWeight: 300, color: colors.text, lineHeight: 1, fontFamily: "inherit" }}>{score}</span>
        <span style={{ fontSize: 10, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.08em", marginTop: 4 }}>Score</span>
      </div>
    </div>
  );
}

export function VerdictHeader({ result, compositeScore, onSeverityClick }: { result: ExecEvaluation; compositeScore: number; onSeverityClick?: () => void }) {
  const tint = getVerdictTint(compositeScore);
  const sentence = generateVerdictSentence(result.reasons, result.verdict);
  const [showInfo, setShowInfo] = React.useState<string | null>(null);

  const structural = result.scores?.structural_integrity ?? 0;
  const evidence   = result.scores?.evidence_support ?? 0;
  const exposure   = result.scores?.exposure_risk ?? 0;

  const subScores = [
    {
      label: "Structural",
      value: structural,
      barColor: "#2d6a4f",
      barPct: structural,
      info: "Measures how logically connected and well-ordered the claims are. Strong structure means arguments build on each other without contradiction. Weak structure creates gaps that reviewers will exploit. This score reflects the document's internal architecture. Does your argument hold together end to end?",
    },
    {
      label: "Evidence",
      value: evidence,
      barColor: "#2d6a4f",
      barPct: evidence,
      info: "Assesses whether assertions are backed by verifiable, attributed sources. Unsubstantiated claims and superlatives lower this score. High evidence quality signals that every major claim can withstand scrutiny. This is the score most likely to be challenged in formal review. Can each key claim be independently verified?",
    },
    {
      label: "Exposure",
      value: exposure,
      barColor: exposure > 40 ? "#b5722a" : "#2d6a4f",
      barPct: exposure,
      info: "Quantifies language patterns that create legal, reputational, or rhetorical risk. High exposure means the document contains statements that could be quoted out of context or challenged in adversarial settings. Low exposure is better. Are there phrases here that could be turned against you?",
    },
  ];

  const verdictIsPass = result.verdict === "PASS";
  const verdictIsWarn = result.verdict === "WARN";
  const badgeBg    = verdictIsPass ? "#e8f5ee" : verdictIsWarn ? "#fdf3e7" : "#fbeaec";
  const badgeColor = verdictIsPass ? "#2d6a4f" : verdictIsWarn ? "#b5722a" : "#9b2335";
  const badgeLabel = verdictIsPass ? "✓ Stability Pass" : verdictIsWarn ? "⚠ Review Needed" : "✕ Fail";

  // Gauge dimensions
  const size = 96;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, compositeScore)) / 100;
  const dashOffset = circumference * (1 - progress);
  const center = size / 2;

  return (
    <div suppressHydrationWarning style={{
      backgroundColor: "#ffffff",
      border: "1px solid #e4dfd5",
      borderRadius: 16,
      padding: "28px 32px",
      display: "flex",
      alignItems: "center",
      gap: 32,
      flexWrap: "wrap",
    }}>
      {/* LEFT: Verdict text */}
      <div style={{ flex: "1 1 300px", minWidth: 260 }}>
        <p style={{
          fontSize: 22,
          fontStyle: "italic",
          fontFamily: "'Playfair Display', 'Georgia', serif",
          fontWeight: 500,
          color: "#1a1814",
          lineHeight: 1.35,
          margin: "0 0 12px 0",
        }}>
          {sentence}
        </p>
        <p style={{ fontSize: 13, color: "#6b6560", lineHeight: 1.65, margin: 0 }}>
          The document is well-structured and largely defensible. A few areas use language that could be challenged or quoted out of context — these are flagged below with suggested fixes. No critical issues were found.
        </p>
      </div>

      {/* CENTER: Ring + badge */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <div style={{ position: "relative", width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
            <circle cx={center} cy={center} r={radius} fill="none" stroke="#e4dfd5" strokeWidth={strokeWidth} />
            <circle cx={center} cy={center} r={radius} fill="none" stroke="#2d6a4f" strokeWidth={strokeWidth}
              strokeDasharray={circumference} strokeDashoffset={dashOffset} strokeLinecap="round"
              style={{ transition: "stroke-dashoffset 1s ease-out" }} />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 26, fontWeight: 400, color: "#1a1814", lineHeight: 1, fontFamily: "'Playfair Display', Georgia, serif" }}>{compositeScore}</span>
            <span style={{ fontSize: 9, color: "#a09890", textTransform: "uppercase", letterSpacing: "0.1em", marginTop: 3 }}>Score</span>
          </div>
        </div>
        {/* Stability badge */}
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 5,
          padding: "4px 12px", borderRadius: 20,
          background: badgeBg, color: badgeColor,
          fontSize: 12, fontWeight: 600,
        }}>
          {badgeLabel}
        </div>
      </div>

      {/* RIGHT: Sub-scores */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, minWidth: 200, flexShrink: 0 }}>
        {subScores.map(ss => (
          <div key={ss.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Label + info */}
            <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 110 }}>
              <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#a09890" }}>
                {ss.label}
              </span>
              {/* Info button */}
              <div style={{ position: "relative", display: "inline-flex" }}
                onMouseEnter={() => setShowInfo(ss.label)}
                onMouseLeave={() => setShowInfo(null)}
              >
                <div style={{
                  width: 14, height: 14, borderRadius: "50%",
                  border: "1px solid #e4dfd5", background: "none",
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  fontSize: 9, fontWeight: 700, color: "#a09890", cursor: "pointer", lineHeight: 1,
                }}>i</div>
                {showInfo === ss.label && (
                  <div style={{
                    position: "absolute", bottom: "calc(100% + 6px)", left: "50%",
                    transform: "translateX(-50%)",
                    background: "#1a1814", color: "white",
                    fontSize: 11, padding: "8px 12px", borderRadius: 6,
                    whiteSpace: "normal", width: 240, lineHeight: 1.5,
                    zIndex: 50, pointerEvents: "none",
                    boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
                  }}>
                    {ss.info}
                  </div>
                )}
              </div>
            </div>
            {/* Score value */}
            <span style={{ fontSize: 20, color: "#1a1814", fontFamily: "'Playfair Display', Georgia, serif", lineHeight: 1, minWidth: 32, textAlign: "right" as const }}>
              {ss.value}
            </span>
            {/* Bar */}
            <div style={{ flex: 1, minWidth: 80, height: 3, background: "#e4dfd5", borderRadius: 2, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${ss.barPct}%`, background: ss.barColor, borderRadius: 2, transition: "width 0.5s ease" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}


export function ReEvaluateCTA({ onReEvaluate }: { onReEvaluate: () => void }) {
  return (
    <button suppressHydrationWarning onClick={onReEvaluate} style={{ width: "100%", padding: "14px 24px", borderRadius: 10, border: `1px dashed ${colors.border}`, backgroundColor: colors.accentBlueBg, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 10, transition: "all 0.2s ease" }}>
      <span style={{ fontSize: 16 }}>📝</span>
      <span style={{ fontSize: 13, fontWeight: 500, color: colors.text }}>Re-Evaluate</span>
      <span style={{ fontSize: 11, color: colors.textDim, marginLeft: 4 }}>Improve Score</span>
    </button>
  );
}

export function StickyVerdictBar({ result, compositeScore, visible, scores, viewMode }: { result: ExecEvaluation; compositeScore: number; visible: boolean; scores?: { structural_integrity: number; evidence_support: number; exposure_risk: number }; viewMode?: string }) {
  const tint = getVerdictTint(compositeScore);
  const critCount = result.reasons.filter((r) => r.severity === "CRITICAL").length;
  const highCount = result.reasons.filter((r) => r.severity === "HIGH").length;
  const medCount = result.reasons.filter((r) => r.severity === "MED").length;
  const lowCount = result.reasons.filter((r) => r.severity === "LOW").length;
  const fixCount = result.reasons.filter((r) => r.severity === "CRITICAL" || (r.severity === "HIGH" && PLAIN_ENGLISH[r.code]?.repair?.length > 0)).length;
  const getScoreColor = (val: number, isExposure: boolean) => isExposure ? (val >= 70 ? colors.high.text : val >= 50 ? colors.medium.text : colors.pass.text) : (val >= 70 ? colors.pass.text : val >= 50 ? colors.warn.text : colors.fail.text);

  return (
    <div suppressHydrationWarning className={`sticky-verdict-bar ${visible ? "visible" : ""}`}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 24px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, padding: "10px 20px", backgroundColor: colors.glassBar, backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", borderRadius: 10, border: `1px solid ${colors.border}`, boxShadow: colors.glassShadow, flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 22, fontWeight: 600, color: tint.gauge, fontFamily: "'SF Mono', Monaco, monospace" }}>{compositeScore}</span>
          </div>
          {scores && (
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <span style={{ fontSize: 11, color: colors.textDim }}>S</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: getScoreColor(scores.structural_integrity, false), fontFamily: "'SF Mono', Monaco, monospace" }}>{scores.structural_integrity}</span>
              <span style={{ fontSize: 11, color: colors.textDim }}>EV</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: getScoreColor(scores.evidence_support, false), fontFamily: "'SF Mono', Monaco, monospace" }}>{scores.evidence_support}</span>
              <span style={{ fontSize: 11, color: colors.textDim }}>EX</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: getScoreColor(scores.exposure_risk, true), fontFamily: "'SF Mono', Monaco, monospace" }}>{scores.exposure_risk}</span>
            </div>
          )}
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {critCount > 0 && <span style={{ fontSize: 11, color: colors.critical.text, fontWeight: 600 }}>{critCount} CRIT</span>}
            {highCount > 0 && <span style={{ fontSize: 11, color: colors.high.text, fontWeight: 600 }}>{highCount} HIGH</span>}
            {medCount > 0 && <span style={{ fontSize: 11, color: colors.medium.text }}>{medCount} MED</span>}
            {lowCount > 0 && <span style={{ fontSize: 11, color: colors.low.text }}>{lowCount} LOW</span>}
          </div>
          {fixCount > 0 && (
            <button onClick={() => { const el = document.getElementById("fix-before-filing-anchor"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 12px", borderRadius: 6, backgroundColor: colors.fail.bg, border: `1px solid ${colors.fail.border}`, cursor: "pointer" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: colors.fail.text }}>Fix: {fixCount}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function ActionBuckets({ reasons, onFindingClick, onSwitchToDocument }: { reasons: ExecEvaluation["reasons"]; onFindingClick?: (occurrenceId: string) => void; onSwitchToDocument?: () => void }) {
  const [expandedCards, setExpandedCards] = React.useState<Set<number>>(new Set());
  const [showAllInBucket, setShowAllInBucket] = React.useState<Record<string, boolean>>({});

  function toggleCard(idx: number) {
    setExpandedCards(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx); else next.add(idx);
      return next;
    });
  }

  const buckets: Array<{
    key: string;
    dot: string;
    label: string;
    sublabel: string;
    items: Array<{ reason: ExecEvaluation["reasons"][0]; globalIdx: number }>;
  }> = [
    {
      key: "fix",
      dot: "#b5722a",
      label: "FIX · NEEDS ATTENTION",
      sublabel: "finding",
      items: reasons
        .map((r, i) => ({ reason: r, globalIdx: i }))
        .filter(({ reason }) => reason.severity === "CRITICAL" || reason.severity === "HIGH"),
    },
    {
      key: "review",
      dot: "#c49a1a",
      label: "REVIEW · YOUR CALL",
      sublabel: "finding",
      items: reasons
        .map((r, i) => ({ reason: r, globalIdx: i }))
        .filter(({ reason }) => reason.severity === "MED"),
    },
    {
      key: "clear",
      dot: "#52b788",
      label: "CLEAR · NO ACTION NEEDED",
      sublabel: "finding",
      items: reasons
        .map((r, i) => ({ reason: r, globalIdx: i }))
        .filter(({ reason }) => reason.severity === "LOW"),
    },
  ];

  const sevDot: Record<string, string> = {
    CRITICAL: "#9b2335",
    HIGH: "#b5722a",
    MED: "#c49a1a",
    LOW: "#52b788",
  };

  return (
    <div suppressHydrationWarning style={{ display: "flex", flexDirection: "column" }}>
      {/* Intro */}
      <p style={{ fontSize: 14, color: "#6b6560", lineHeight: 1.6, marginBottom: 20, paddingBottom: 20, borderBottom: "1px solid #e4dfd5" }}>
        Findings are grouped by what action you should take. <strong style={{ color: "#1a1814" }}>Fix</strong> items are clear improvements. <strong style={{ color: "#1a1814" }}>Review</strong> items are judgment calls — flag them if context matters. <strong style={{ color: "#1a1814" }}>Clear</strong> items passed without issues.
      </p>

      {buckets.map(bucket => {
        if (bucket.items.length === 0) return null;
        const showAll = showAllInBucket[bucket.key] || false;
        const visibleItems = showAll ? bucket.items : bucket.items.slice(0, 2);

        return (
          <div key={bucket.key}>
            {/* Severity group header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "24px 0 12px" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: bucket.dot, flexShrink: 0 }} />
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase" as const, color: bucket.dot }}>
                {bucket.label}
              </span>
              <span style={{ fontSize: 12, color: "#a09890" }}>
                {bucket.items.length} {bucket.items.length === 1 ? bucket.sublabel : bucket.sublabel + "s"}
              </span>
              <div style={{ flex: 1, height: 1, background: "#e4dfd5" }} />
            </div>

            {/* Cards */}
            {visibleItems.map(({ reason, globalIdx }) => {
              const plain = PLAIN_ENGLISH[reason.code];
              const isOpen = expandedCards.has(globalIdx);
              const dot = sevDot[reason.severity] || "#a09890";
              const firstOcc = reason.occurrences?.[0];

              return (
                <div key={globalIdx} style={{
                  background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 12,
                  marginBottom: 14, overflow: "hidden",
                  boxShadow: isOpen ? "0 2px 12px rgba(0,0,0,0.06)" : "none",
                  transition: "box-shadow 0.15s",
                }}>
                  {/* Card header */}
                  <div
                    onClick={() => toggleCard(globalIdx)}
                    style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "20px 22px", cursor: "pointer" }}
                  >
                    {/* Severity dot */}
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: dot, flexShrink: 0, marginTop: 6 }} />

                    {/* Body */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase" as const, color: "#a09890", marginBottom: 4 }}>
                        {plain?.label || reason.code.replace(/_/g, " ")}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1814", marginBottom: 6, lineHeight: 1.4 }}>
                        {plain?.description || reason.why}
                      </div>
                      {!isOpen && (
                        <div style={{ fontSize: 13, color: "#6b6560", lineHeight: 1.6 }}>
                          {reason.why}
                        </div>
                      )}
                    </div>

                    {/* Expand button */}
                    <div style={{
                      flexShrink: 0, width: 28, height: 28, borderRadius: "50%",
                      border: `1px solid ${isOpen ? "#1a1814" : "#e4dfd5"}`,
                      background: isOpen ? "#1a1814" : "#f0ede6",
                      color: isOpen ? "white" : "#a09890",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 16, marginTop: 2,
                      transform: isOpen ? "rotate(45deg)" : "none",
                      transition: "all 0.15s",
                      userSelect: "none" as const,
                    }}>
                      +
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {isOpen && (
                    <>
                      <div style={{ borderTop: "1px solid #e4dfd5", background: "#f7f5f0" }}>
                        <div style={{ padding: "20px 22px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                          {/* Left: Why this matters */}
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#a09890", marginBottom: 8 }}>
                              Why this matters
                            </div>
                            {firstOcc?.text && (
                              <div style={{ fontStyle: "italic", color: "#6b6560", fontSize: 13, background: "#ffffff", borderLeft: "3px solid #e4dfd5", padding: "10px 14px", borderRadius: "0 6px 6px 0", marginBottom: 8, lineHeight: 1.6 }}>
                                "{firstOcc.text.length > 160 ? firstOcc.text.slice(0, 160).replace(/\s+\S*$/, '') + '…' : firstOcc.text}"
                              </div>
                            )}
                            <div style={{ fontSize: 13, color: "#6b6560", lineHeight: 1.65 }}>
                              {reason.why}
                            </div>
                          </div>

                          {/* Right: Suggested fix */}
                          {plain?.repair && plain.repair.length > 0 && (
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#a09890", marginBottom: 8 }}>
                                Suggested Fix
                              </div>
                              <div style={{ background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 8, padding: "14px 16px" }}>
                                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#2d6a4f", marginBottom: 8 }}>
                                  ✦ How to address this
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                                  {plain.repair.map((r, ri) => (
                                    <div key={ri} style={{ fontSize: 13, color: "#6b6560", paddingLeft: 16, position: "relative" }}>
                                      <span style={{ position: "absolute", left: 0, color: "#2d6a4f" }}>→</span>
                                      {r}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Action buttons */}
                        <div style={{ display: "flex", gap: 8, padding: "0 22px 18px" }}>
                          <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 7, border: "1px solid #e8f5ee", background: "#e8f5ee", color: "#2d6a4f", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
                            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path d="M5 13l4 4L19 7"/></svg>
                            Mark Resolved
                          </button>
                          <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 7, border: "1px solid #e4dfd5", background: "#ffffff", color: "#6b6560", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
                            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                            Suggest Edit
                          </button>
                          {onFindingClick && firstOcc?.id && (
                            <button
                              onClick={(e) => { e.stopPropagation(); onFindingClick(firstOcc.id); onSwitchToDocument?.(); }}
                              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 7, border: "1px solid #e4dfd5", background: "#ffffff", color: "#6b6560", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}
                            >
                              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                              View in Document
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            {/* Show more */}
            {!showAll && bucket.items.length > 2 && (
              <button
                onClick={() => setShowAllInBucket(prev => ({ ...prev, [bucket.key]: true }))}
                style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #e4dfd5", background: "transparent", color: "#a09890", fontSize: 13, cursor: "pointer", marginBottom: 8, fontFamily: "inherit" }}
              >
                Show {bucket.items.length - 2} more ↓
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}


/**
 * CalibratedActionBuckets — Chunk 5 calibrated consumer.
 * Renders findings grouped by engine-provided bucket (not severity-derived).
 * Bucket assignment is engine authority; this component only renders.
 */
export function CalibratedActionBuckets({ executiveView, onFindingClick, onSwitchToDocument }: {
  executiveView: ExecutiveConsumerViewModel;
  onFindingClick?: (occurrenceId: string) => void;
  onSwitchToDocument?: () => void;
}) {
  const [expandedCards, setExpandedCards] = React.useState<Set<string>>(new Set());
  const [showAllInBucket, setShowAllInBucket] = React.useState<Record<string, boolean>>({});

  function toggleCard(id: string) {
    setExpandedCards(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const sevDot: Record<string, string> = {
    CRITICAL: "#9b2335",
    HIGH: "#b5722a",
    MED: "#c49a1a",
    LOW: "#52b788",
  };

  const bucketDot: Record<string, string> = {
    "fix_before_filing": "#b5722a",
    "critical-risk": "#9b2335",
    "high-risk": "#b5722a",
    "review_and_decide": "#c49a1a",
    "moderate-risk": "#c49a1a",
    "noted": "#52b788",
    "low-risk": "#52b788",
    "unbucketed": "#a09890",
  };

  const groups = executiveView.findings.byBucket;

  return (
    <div suppressHydrationWarning style={{ display: "flex", flexDirection: "column" }}>
      <p style={{ fontSize: 14, color: "#6b6560", lineHeight: 1.6, marginBottom: 20, paddingBottom: 20, borderBottom: "1px solid #e4dfd5" }}>
        Findings are grouped by engine-assigned action bucket. <strong style={{ color: "#1a1814" }}>Fix</strong> items are clear improvements. <strong style={{ color: "#1a1814" }}>Review</strong> items are judgment calls. <strong style={{ color: "#1a1814" }}>Clear</strong> items need no action.
      </p>

      {/* Summary counts */}
      <div style={{ display: "flex", gap: 16, marginBottom: 16, fontSize: 12, color: "#6b6560" }}>
        <span>{executiveView.findings.active.length} active</span>
        {executiveView.findings.suppressed.length > 0 && (
          <span style={{ color: "#a09890" }}>{executiveView.findings.suppressed.length} suppressed</span>
        )}
      </div>

      {groups.map(group => {
        if (group.rows.length === 0) return null;
        const showAll = showAllInBucket[group.bucket] || false;
        const visibleItems = showAll ? group.rows : group.rows.slice(0, 2);
        const dot = bucketDot[group.bucket] || "#a09890";
        const displayLabel = BUCKET_DISPLAY[group.bucket] || group.bucket.replace(/[_-]/g, " ").toUpperCase();

        return (
          <div key={group.bucket}>
            {/* Bucket group header */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "24px 0 12px" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: dot, flexShrink: 0 }} />
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase" as const, color: dot }}>
                {displayLabel}
              </span>
              <span style={{ fontSize: 12, color: "#a09890" }}>
                {group.count} {group.count === 1 ? "finding" : "findings"}
              </span>
              <div style={{ flex: 1, height: 1, background: "#e4dfd5" }} />
            </div>

            {/* Cards */}
            {visibleItems.map((row) => {
              const isOpen = expandedCards.has(row.id);
              const sev = row.severity;
              const dot = sevDot[sev] || "#a09890";
              const plain = PLAIN_ENGLISH[row.code];
              const firstSpan = row.evidenceSpans[0];

              return (
                <div key={row.id} style={{
                  background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 12,
                  marginBottom: 14, overflow: "hidden",
                  boxShadow: isOpen ? "0 2px 12px rgba(0,0,0,0.06)" : "none",
                  transition: "box-shadow 0.15s",
                }}>
                  {/* Card header */}
                  <div
                    onClick={() => toggleCard(row.id)}
                    style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "20px 22px", cursor: "pointer" }}
                  >
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: dot, flexShrink: 0, marginTop: 6 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase" as const, color: "#a09890", marginBottom: 4 }}>
                        {row.title}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 600, color: "#1a1814", marginBottom: 6, lineHeight: 1.4 }}>
                        {plain?.description || row.message || row.code}
                      </div>
                      {!isOpen && row.message && (
                        <div style={{ fontSize: 13, color: "#6b6560", lineHeight: 1.6 }}>
                          {row.message}
                        </div>
                      )}
                    </div>
                    <div style={{
                      flexShrink: 0, width: 28, height: 28, borderRadius: "50%",
                      border: `1px solid ${isOpen ? "#1a1814" : "#e4dfd5"}`,
                      background: isOpen ? "#1a1814" : "#f0ede6",
                      color: isOpen ? "white" : "#a09890",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 16, marginTop: 2,
                      transform: isOpen ? "rotate(45deg)" : "none",
                      transition: "all 0.15s",
                      userSelect: "none" as const,
                    }}>+</div>
                  </div>

                  {/* Expanded detail */}
                  {isOpen && (
                    <>
                      <div style={{ borderTop: "1px solid #e4dfd5", background: "#f7f5f0" }}>
                        <div style={{ padding: "20px 22px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#a09890", marginBottom: 8 }}>
                              Evidence
                            </div>
                            {row.evidenceSpans.map((span, si) => (
                              <div key={si} style={{ fontStyle: "italic", color: "#6b6560", fontSize: 13, background: "#ffffff", borderLeft: "3px solid #e4dfd5", padding: "10px 14px", borderRadius: "0 6px 6px 0", marginBottom: 8, lineHeight: 1.6 }}>
                                "{span.text.length > 160 ? span.text.slice(0, 160).replace(/\s+\S*$/, '') + '...' : span.text}"
                              </div>
                            ))}
                            {row.message && (
                              <div style={{ fontSize: 13, color: "#6b6560", lineHeight: 1.65, marginTop: 8 }}>
                                {row.message}
                              </div>
                            )}
                          </div>
                          {plain?.repair && plain.repair.length > 0 && (
                            <div>
                              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#a09890", marginBottom: 8 }}>
                                Suggested Fix
                              </div>
                              <div style={{ background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 8, padding: "14px 16px" }}>
                                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                                  {plain.repair.map((r, ri) => (
                                    <div key={ri} style={{ fontSize: 13, color: "#6b6560", paddingLeft: 16, position: "relative" }}>
                                      <span style={{ position: "absolute", left: 0, color: "#2d6a4f" }}>→</span>
                                      {r}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Metadata row */}
                        <div style={{ display: "flex", gap: 12, padding: "0 22px 14px", fontSize: 10, color: "#a09890" }}>
                          <span>Severity: {sev}</span>
                          {row.scoringChannel && <span>Channel: {row.scoringChannel}</span>}
                          {row.penaltyContribution != null && <span>Penalty: {row.penaltyContribution.toFixed(2)}</span>}
                          {row.adjustedBy.length > 0 && <span>Adjusted: {row.adjustedBy.map(a => a.action).join(", ")}</span>}
                        </div>

                        {/* Action buttons */}
                        <div style={{ display: "flex", gap: 8, padding: "0 22px 18px" }}>
                          {onFindingClick && (
                            <button
                              onClick={(e) => { e.stopPropagation(); onFindingClick(row.id); onSwitchToDocument?.(); }}
                              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 7, border: "1px solid #e4dfd5", background: "#ffffff", color: "#6b6560", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}
                            >
                              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                              View in Document
                            </button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })}

            {!showAll && group.rows.length > 2 && (
              <button
                onClick={() => setShowAllInBucket(prev => ({ ...prev, [group.bucket]: true }))}
                style={{ width: "100%", padding: "10px", borderRadius: 8, border: "1px solid #e4dfd5", background: "transparent", color: "#a09890", fontSize: 13, cursor: "pointer", marginBottom: 8, fontFamily: "inherit" }}
              >
                Show {group.rows.length - 2} more
              </button>
            )}
          </div>
        );
      })}

      {/* Suppressed findings summary */}
      {executiveView.findings.suppressed.length > 0 && (
        <details style={{ marginTop: 16 }}>
          <summary style={{ fontSize: 11, color: "#a09890", cursor: "pointer", padding: "6px 0" }}>
            {executiveView.findings.suppressed.length} suppressed finding{executiveView.findings.suppressed.length === 1 ? '' : 's'} (within tolerance)
          </summary>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
            {executiveView.findings.suppressed.map((row) => (
              <div key={row.id} style={{ padding: "8px 10px", border: "1px solid #eee8df", borderRadius: 6, fontSize: 11, opacity: 0.7 }}>
                <span style={{ fontSize: 9, padding: "1px 5px", borderRadius: 3, backgroundColor: "#f0f0f0", color: "#888", marginRight: 6 }}>{row.severity}</span>
                <span style={{ color: "#a09890" }}>{row.title}</span>
                {row.suppressionReason && (
                  <span style={{ marginLeft: 8, fontSize: 9, color: "#b0a89f" }}>({row.suppressionReason})</span>
                )}
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

export function SectionHeader({ label, infoText }: { label: string; infoText?: string }) {
  const [showInfo, setShowInfo] = React.useState(false);
  return (
    <span suppressHydrationWarning style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span style={{ fontSize: 11, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
      {infoText && (
        <span style={{ position: "relative", display: "inline-flex" }} onMouseEnter={() => setShowInfo(true)} onMouseLeave={() => setShowInfo(false)} onClick={() => setShowInfo(!showInfo)}>
          <span style={{ width: 16, height: 16, borderRadius: "50%", border: `1px solid ${colors.textDim}`, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: colors.textDim, cursor: "pointer", lineHeight: 1 }}>i</span>
          {showInfo && (
            <span style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, backgroundColor: colors.tooltipBg, border: `1px solid ${colors.border}`, borderRadius: 8, padding: "10px 14px", minWidth: 240, maxWidth: 320, boxShadow: colors.tooltipShadow, zIndex: 50, fontSize: 11, color: colors.textMuted, lineHeight: 1.5, textTransform: "none", letterSpacing: "normal" }}>{infoText}</span>
          )}
        </span>
      )}
    </span>
  );
}

export function Card({ children }: { children: React.ReactNode }) {
  return <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>{children}</div>;
}

export function NamedClaimTable({ claims }: { claims: NamedClaim[] }) {
  const [filter, setFilter] = useState<"ALL" | "EXTERNAL_VERIFIABLE" | "INTERNAL_ONLY" | "UNATTRIBUTED">("ALL");
  const [expanded, setExpanded] = useState(false);
  if (!claims || claims.length === 0) return <Card><SectionHeader label="Named Claim Extractions" /><p style={{ fontSize: 12, color: colors.textDim, marginTop: 12 }}>None detected</p></Card>;

  const deduped = useMemo(() => {
    const map = new Map<string, { claim: NamedClaim; count: number }>();
    claims.forEach(c => {
      const key = `${(c.spanText || c.text).toLowerCase()}|${c.type}|${c.verification}`;
      const existing = map.get(key);
      if (existing) existing.count++;
      else map.set(key, { claim: c, count: 1 });
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.claim.text.localeCompare(b.claim.text));
  }, [claims]);

  const filtered = filter === "ALL" ? deduped : deduped.filter(d => d.claim.verification === filter);
  const visible = expanded ? filtered : filtered.slice(0, 3);
  const filters: Array<{ key: typeof filter; label: string }> = [
    { key: "ALL", label: "All" }, { key: "EXTERNAL_VERIFIABLE", label: "External" },
    { key: "INTERNAL_ONLY", label: "Internal" }, { key: "UNATTRIBUTED", label: "Unattributed" },
  ];

  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <SectionHeader label={`Named Claim Extractions (${deduped.length} unique)`} />
        <div style={{ display: "flex", gap: 6 }}>
          {filters.map(f => {
            const active = filter === f.key;
            const c = f.key === "ALL" ? null : verificationColor(f.key);
            return <button key={f.key} onClick={() => setFilter(f.key)} style={{ padding: "3px 10px", fontSize: 10, borderRadius: 4, cursor: "pointer", border: `1px solid ${active ? (c?.border ?? colors.border) : colors.borderLight}`, backgroundColor: active ? (c?.bg ?? colors.accentBlueBg) : "transparent", color: active ? (c?.text ?? colors.text) : colors.textDim }}>{f.label}</button>;
          })}
        </div>
      </div>
      <div style={{ marginTop: 16 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>{["Claim", "Type", "#", "Verification"].map(h => <th key={h} style={{ textAlign: "left", padding: "8px 10px", fontSize: 10, color: colors.textDim, textTransform: "uppercase", letterSpacing: "0.04em", borderBottom: `1px solid ${colors.border}` }}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {visible.map(({ claim, count }, idx) => {
              const vc = verificationColor(claim.verification);
              return (
                <tr key={idx} style={{ borderBottom: `1px solid ${colors.borderLight}` }}>
                  <td style={{ padding: "10px", fontSize: 12, color: colors.textMuted, maxWidth: 260, wordBreak: "break-word" }}>{claim.spanText || claim.text}</td>
                  <td style={{ padding: "10px" }}><span style={{ padding: "2px 8px", fontSize: 10, borderRadius: 4, backgroundColor: colors.accentBlueBg, color: colors.textDim, border: `1px solid ${colors.borderLight}` }}>{claim.type}</span></td>
                  <td style={{ padding: "10px", fontSize: 12, color: count > 1 ? colors.text : colors.textDim, fontFamily: "'SF Mono', Monaco, monospace" }}>{count > 1 ? `${count}×` : "1"}</td>
                  <td style={{ padding: "10px" }}><span style={{ padding: "2px 8px", fontSize: 10, borderRadius: 4, backgroundColor: vc.bg, color: vc.text, border: `1px solid ${vc.border}` }}>{verificationLabel(claim.verification)}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {filtered.length > 3 && <button onClick={() => setExpanded(!expanded)} style={{ marginTop: 12, padding: "6px 12px", fontSize: 11, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 4, cursor: "pointer" }}>{expanded ? "Show top 3 ↑" : `Show all ${filtered.length} ↓`}</button>}
    </Card>
  );
}

export function MethodologyGapsCard({ gaps }: { gaps: MethodologyGap[] }) {
  const [showAll, setShowAll] = React.useState(false);
  if (!gaps || gaps.length === 0) return <Card><SectionHeader label="Methodology Gaps" /><p style={{ fontSize: 12, color: colors.textDim, marginTop: 12 }}>None detected</p></Card>;
  const visible = showAll ? gaps : gaps.slice(0, 3);
  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader label={`Methodology Gaps (${gaps.length})`} />
        {gaps.length > 3 && <button onClick={() => setShowAll(!showAll)} style={{ fontSize: 10, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.border}`, borderRadius: 4, padding: "3px 10px", cursor: "pointer" }}>{showAll ? "Show top 3 ↑" : `Show all ${gaps.length} ↓`}</button>}
      </div>
      <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 14 }}>
        {visible.map((gap, idx) => {
          const sevColor = gap.severity === "HIGH" || gap.severity === "CRITICAL" ? colors.high : gap.severity === "MED" ? colors.medium : colors.low;
          return (
            <div key={idx} style={{ backgroundColor: colors.bg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, fontWeight: 500, color: colors.text, flex: 1, wordBreak: "break-word", lineHeight: 1.5 }}>{cleanEvidenceForDisplay(gap.context)}</span>
                {gap.severity && <span style={{ padding: "2px 8px", fontSize: 10, borderRadius: 4, backgroundColor: sevColor.bg, color: sevColor.text, border: `1px solid ${sevColor.border}` }}>{gap.severity}</span>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {(gap.missingFields || []).map((field, fi) => (
                  <div key={fi} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 14, height: 14, borderRadius: 3, border: `1.5px solid ${colors.fail.text}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 9, color: colors.fail.text }}>✕</span>
                    <span style={{ fontSize: 11, color: colors.textMuted }}>{field}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function InternalEvidenceRegister({ claims }: { claims: InternalEvidenceClaim[] }) {
  const [showAll, setShowAll] = React.useState(false);
  if (!claims || claims.length === 0) return <Card><SectionHeader label="Internal Evidence Register" /><p style={{ fontSize: 12, color: colors.textDim, marginTop: 12 }}>None detected</p></Card>;
  const visible = showAll ? claims : claims.slice(0, 3);
  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader label={`Internal Evidence Register (${claims.length})`} />
        {claims.length > 3 && <button onClick={() => setShowAll(!showAll)} style={{ fontSize: 10, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.border}`, borderRadius: 4, padding: "3px 10px", cursor: "pointer" }}>{showAll ? "Show top 3 ↑" : `Show all ${claims.length} ↓`}</button>}
      </div>
      <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 14 }}>
        {visible.map((claim, idx) => (
          <div key={idx} style={{ backgroundColor: colors.bg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, padding: 14, borderLeft: `3px solid ${colors.internal.border}` }}>
            <p style={{ fontSize: 12, color: colors.text, margin: 0, lineHeight: 1.5, fontWeight: 600 }}>{claim.text}</p>
            {claim.context && <p style={{ fontSize: 11, color: colors.textDim, marginTop: 6, fontStyle: "italic", lineHeight: 1.5 }}>{cleanEvidenceForDisplay(claim.context)}</p>}
            <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 5 }}>
              <span style={{ fontSize: 10, color: colors.internal.text, textTransform: "uppercase", letterSpacing: "0.04em" }}>Artifacts Required</span>
              {(claim.artifactsRequired || []).map((a, ai) => (
                <div key={ai} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 14, height: 14, borderRadius: 3, border: `1.5px solid ${colors.internal.text}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontSize: 8, color: colors.internal.text }}>○</span>
                  <span style={{ fontSize: 11, color: colors.textMuted }}>{a}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function DecisionSupportMapSection({ links }: { links: DecisionSupportLink[] }) {
  const [showAll, setShowAll] = React.useState(false);
  const [expandedCards, setExpandedCards] = React.useState<Record<number, boolean>>({});
  if (!links || links.length === 0) return <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}><SectionHeader label="Decision Support Map" /><p style={{ fontSize: 12, color: colors.textDim, marginTop: 12 }}>None detected</p></div>;

  const sorted = [...links].sort((a, b) => b.riskSummary.flagCount - a.riskSummary.flagCount);
  const visible = showAll ? sorted : sorted.slice(0, 3);
  const toggleCard = (idx: number) => setExpandedCards((prev) => ({ ...prev, [idx]: !prev[idx] }));

  return (
    <div suppressHydrationWarning style={{ backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 12, padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <SectionHeader label={`Decision Support Map (${links.length})`} />
        {sorted.length > 3 && <button onClick={() => setShowAll(!showAll)} style={{ fontSize: 10, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.border}`, borderRadius: 4, padding: "3px 10px", cursor: "pointer" }}>{showAll ? "Show top 3 ↑" : `Show all ${sorted.length} ↓`}</button>}
      </div>
      <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
        {visible.map((link, idx) => {
          const risk = riskLabel(link.riskSummary.flagCount);
          const isOpen = expandedCards[idx] || false;
          return (
            <div key={idx} style={{ backgroundColor: colors.altCardBg, border: `1px solid ${colors.borderLight}`, borderRadius: 8, overflow: "hidden", borderLeft: `3px solid ${risk.color.border}` }}>
              <button onClick={() => toggleCard(idx)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", backgroundColor: "transparent", border: "none", cursor: "pointer", textAlign: "left" }}>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: colors.text }}>{link.decisionAction}</span>
                  {link.decisionAmount && <span style={{ marginLeft: 8, fontSize: 12, color: colors.textMuted, fontFamily: "'SF Mono', Monaco, monospace" }}>{link.decisionAmount}</span>}
                </div>
                <span style={{ padding: "3px 10px", fontSize: 10, borderRadius: 4, backgroundColor: risk.color.bg, color: risk.color.text, border: `1px solid ${risk.color.border}` }}>{risk.label} Risk</span>
                <span style={{ fontSize: 11, color: colors.textDim, transition: "transform 0.2s ease", transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", marginLeft: 4 }}>▼</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}