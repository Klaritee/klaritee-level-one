"use client";

import React, { useState } from "react";

type ChecklistItem = {
  code: string;
  title: string;
  actions: string[];
  effort: string;
  severity: string;
  score?: number;
};

type DiligenceChecklistProps = {
  checklist: ChecklistItem[];
  documentType: string;
  defaultExpanded?: boolean;
  theme?: "dark" | "light";
};

// ── Dual Violet Palettes ──
const DARK_VIOLET = {
  text: "#a1a1aa",
  textBright: "#d4d4d8",
  bg: "rgba(51, 51, 51, 0.3)",
  bgHover: "rgba(51, 51, 51, 0.45)",
  border: "rgba(51, 51, 51, 0.5)",
  borderLight: "rgba(51, 51, 51, 0.3)",
  checkBg: "rgba(51, 51, 51, 0.4)",
  progressBg: "rgba(51, 51, 51, 0.3)",
  progressFill: "#a1a1aa",
  progressTrack: "rgba(51, 51, 51, 0.4)",
};

const LIGHT_VIOLET = {
  text: "#6B7280",
  textBright: "#374151",
  bg: "rgba(0, 0, 0, 0.03)",
  bgHover: "rgba(0, 0, 0, 0.05)",
  border: "rgba(0, 0, 0, 0.10)",
  borderLight: "rgba(0, 0, 0, 0.07)",
  checkBg: "rgba(0, 0, 0, 0.05)",
  progressBg: "rgba(0, 0, 0, 0.04)",
  progressFill: "#6B7280",
  progressTrack: "rgba(0, 0, 0, 0.06)",
};

// ── Dual Effort Styles ──
const DARK_EFFORT: Record<string, { bg: string; text: string; border: string }> = {
  Low: { bg: "rgba(34, 197, 94, 0.12)", text: "#4ade80", border: "rgba(34, 197, 94, 0.3)" },
  Medium: { bg: "rgba(234, 179, 8, 0.12)", text: "#facc15", border: "rgba(234, 179, 8, 0.3)" },
  High: { bg: "rgba(239, 68, 68, 0.12)", text: "#f87171", border: "rgba(239, 68, 68, 0.3)" },
};

const LIGHT_EFFORT: Record<string, { bg: string; text: string; border: string }> = {
  Low: { bg: "rgba(34, 197, 94, 0.06)", text: "#16A34A", border: "rgba(34, 197, 94, 0.2)" },
  Medium: { bg: "rgba(234, 179, 8, 0.06)", text: "#B45309", border: "rgba(234, 179, 8, 0.2)" },
  High: { bg: "rgba(239, 68, 68, 0.06)", text: "#DC2626", border: "rgba(239, 68, 68, 0.2)" },
};

// ── Dual Severity Styles ──
const DARK_SEV: Record<string, { text: string; border: string }> = {
  CRITICAL: { text: "#f87171", border: "rgba(239, 68, 68, 0.3)" },
  HIGH: { text: "#fb923c", border: "rgba(249, 115, 22, 0.3)" },
  MED: { text: "#facc15", border: "rgba(234, 179, 8, 0.3)" },
  LOW: { text: "#94a3b8", border: "rgba(100, 116, 139, 0.3)" },
};

const LIGHT_SEV: Record<string, { text: string; border: string }> = {
  CRITICAL: { text: "#DC2626", border: "rgba(239, 68, 68, 0.2)" },
  HIGH: { text: "#C2410C", border: "rgba(249, 115, 22, 0.2)" },
  MED: { text: "#B45309", border: "rgba(234, 179, 8, 0.2)" },
  LOW: { text: "#64748B", border: "rgba(100, 116, 139, 0.15)" },
};

// ── Theme-aware Colors ──
const THEME = {
  dark: {
    containerBg: "#111113",
    cardBg: "#0a0a0b",
    headerText: "#e4e4e7",
    bodyText: "#a1a1aa",
    mutedText: "#8b8b96",
    dimText: "#6b7280",
    border: "rgba(51, 51, 51, 0.3)",
    borderFaint: "rgba(51, 51, 51, 0.15)",
    hoverBg: "rgba(255, 255, 255, 0.02)",
    checkboxUncheckedBg: "rgba(51, 51, 51, 0.3)",
    checkboxUncheckedBorder: "rgba(100, 100, 100, 0.5)",
    checkboxCheckedBg: "rgba(34, 197, 94, 0.2)",
    checkboxCheckedBorder: "#4ade80",
    checkmark: "#4ade80",
    greenText: "#4ade80",
    greenBg: "rgba(34, 197, 94, 0.04)",
    greenBorder: "rgba(34, 197, 94, 0.2)",
    greenBadgeBg: "rgba(34, 197, 94, 0.12)",
    greenBadgeBorder: "rgba(34, 197, 94, 0.3)",
    hoverChecklist: "rgba(255, 255, 255, 0.03)",
    checkedBg: "rgba(34, 197, 94, 0.06)",
    checkedBorder: "rgba(34, 197, 94, 0.2)",
  },
  light: {
    containerBg: "#FFFFFF",
    cardBg: "#FAF9F6",
    headerText: "#1A1A1A",
    bodyText: "#4B5563",
    mutedText: "#9CA3AF",
    dimText: "#9CA3AF",
    border: "rgba(0, 0, 0, 0.06)",
    borderFaint: "rgba(0, 0, 0, 0.04)",
    hoverBg: "rgba(0, 0, 0, 0.01)",
    checkboxUncheckedBg: "rgba(0, 0, 0, 0.04)",
    checkboxUncheckedBorder: "rgba(0, 0, 0, 0.15)",
    checkboxCheckedBg: "rgba(34, 197, 94, 0.15)",
    checkboxCheckedBorder: "#16A34A",
    checkmark: "#16A34A",
    greenText: "#16A34A",
    greenBg: "rgba(34, 197, 94, 0.04)",
    greenBorder: "rgba(34, 197, 94, 0.2)",
    greenBadgeBg: "rgba(34, 197, 94, 0.06)",
    greenBadgeBorder: "rgba(34, 197, 94, 0.2)",
    hoverChecklist: "rgba(0, 0, 0, 0.03)",
    checkedBg: "rgba(34, 197, 94, 0.04)",
    checkedBorder: "rgba(34, 197, 94, 0.15)",
  },
};

function getContextLabel(docType: string): string {
  const map: Record<string, string> = {
    client_memo: "M&A / Advisory",
    legal_brief: "Legal / Regulatory",
    investor_update: "Investor Relations",
    earnings_communication: "Public Communications",
    internal_policy: "Internal Governance",
    compliance: "Regulatory Compliance",
    press_release: "Public Communications",
    board_communication: "Board / Governance",
    regulatory_filing: "Regulatory Filing",
    marketing_copy: "Public Communications",
    general: "General Review",
  };
  return map[docType] || docType;
}

export default function DiligenceChecklist({
  checklist,
  documentType,
  defaultExpanded = false,
  theme = "dark",
}: DiligenceChecklistProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  // Select palettes based on theme
  const VIOLET = theme === "dark" ? DARK_VIOLET : LIGHT_VIOLET;
  const EFFORT_STYLES = theme === "dark" ? DARK_EFFORT : LIGHT_EFFORT;
  const SEV_STYLES = theme === "dark" ? DARK_SEV : LIGHT_SEV;
  const t = THEME[theme];

  const allKeys: string[] = [];
  checklist.forEach((item, i) => {
    item.actions.forEach((_, ai) => {
      allKeys.push(`${i}-${ai}`);
    });
  });

  const totalItems = allKeys.length;
  const completedItems = allKeys.filter((k) => checked[k]).length;
  const progressPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const toggleCheck = (key: string) => {
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!checklist || checklist.length === 0) return null;

  return (
    <div style={{ backgroundColor: t.containerBg, border: `1px solid ${VIOLET.border}`, borderRadius: 12, overflow: "hidden" }}>
      {/* ── Collapsible Header Bar ── */}
      <button
        onClick={() => setExpanded(!expanded)}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", backgroundColor: VIOLET.bg, border: "none", cursor: "pointer", textAlign: "left", transition: "background-color 0.15s ease" }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = VIOLET.bgHover; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.backgroundColor = VIOLET.bg; }}
      >
        <span style={{ fontSize: 16, flexShrink: 0 }}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <rect x="1" y="1" width="16" height="16" rx="4" stroke={VIOLET.text} strokeWidth="1.5" fill="none" />
            <path d="M5.5 9.5L7.5 11.5L12.5 6.5" stroke={VIOLET.text} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span style={{ fontSize: 13, fontWeight: 600, color: t.headerText, flex: 1 }}>Diligence & Next-Action Checklist</span>
        <span style={{ padding: "3px 10px", fontSize: 10, borderRadius: 4, backgroundColor: VIOLET.checkBg, color: VIOLET.textBright, border: `1px solid ${VIOLET.borderLight}`, whiteSpace: "nowrap" }}>{getContextLabel(documentType)}</span>
        <span style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 12px", borderRadius: 6, backgroundColor: VIOLET.progressBg, border: `1px solid ${VIOLET.borderLight}`, minWidth: 120 }}>
          <span style={{ flex: 1, height: 4, backgroundColor: VIOLET.progressTrack, borderRadius: 2, overflow: "hidden", minWidth: 40 }}>
            <span style={{ display: "block", height: "100%", width: `${progressPct}%`, backgroundColor: progressPct === 100 ? t.greenText : VIOLET.progressFill, borderRadius: 2, transition: "width 0.4s ease, background-color 0.3s ease" }} />
          </span>
          <span style={{ fontSize: 11, fontWeight: 600, color: progressPct === 100 ? t.greenText : VIOLET.text, fontFamily: "'SF Mono', Monaco, monospace", whiteSpace: "nowrap" }}>{completedItems}/{totalItems}</span>
        </span>
        <span style={{ fontSize: 16, fontWeight: 600, color: VIOLET.text, fontFamily: "'SF Mono', Monaco, 'Courier New', monospace", marginRight: 4 }}>{checklist.length}</span>
        <span style={{ fontSize: 12, color: t.mutedText, transition: "transform 0.2s ease", transform: expanded ? "rotate(180deg)" : "rotate(0deg)" }}>▼</span>
      </button>

      {/* ── Expanded Content ── */}
      {expanded && (
        <div style={{ padding: "4px 16px 16px" }}>
          <p style={{ fontSize: 11, color: t.mutedText, margin: "8px 0 14px", fontStyle: "italic", lineHeight: 1.5 }}>
            Context-aware remediation steps for HIGH and CRITICAL findings. Check items as you address them.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {checklist.map((item, i) => {
              const sev = SEV_STYLES[item.severity] || SEV_STYLES.LOW;
              const effort = EFFORT_STYLES[item.effort] || EFFORT_STYLES.Medium;
              const itemKeys = item.actions.map((_, ai) => `${i}-${ai}`);
              const itemCompleted = itemKeys.filter((k) => checked[k]).length;
              const allDone = itemCompleted === item.actions.length;
              const displayName = item.title || item.code || "Unknown";

              return (
                <div key={i} style={{ backgroundColor: allDone ? t.greenBg : t.cardBg, border: `1px solid ${allDone ? t.greenBorder : t.border}`, borderRadius: 8, padding: 14, borderLeft: `3px solid ${allDone ? "rgba(34, 197, 94, 0.5)" : sev.border}`, transition: "all 0.3s ease" }}>
                  {/* Header row */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
                      {allDone && (
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" style={{ flexShrink: 0 }}>
                          <circle cx="7" cy="7" r="6" fill="rgba(34, 197, 94, 0.2)" stroke={t.checkmark} strokeWidth="1.2" />
                          <path d="M4 7L6 9L10 5" stroke={t.checkmark} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                      <span style={{ fontSize: 12, fontWeight: 600, color: allDone ? t.greenText : t.headerText, textDecoration: allDone ? "line-through" : "none", opacity: allDone ? 0.7 : 1 }}>
                        {displayName}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexShrink: 0 }}>
                      <span style={{ padding: "2px 8px", fontSize: 9, fontWeight: 600, borderRadius: 3, backgroundColor: effort.bg, color: effort.text, border: `1px solid ${effort.border}`, textTransform: "uppercase", letterSpacing: "0.04em" }}>{item.effort} effort</span>
                      <span style={{ padding: "2px 8px", fontSize: 9, fontWeight: 600, borderRadius: 3, backgroundColor: `${sev.text}15`, color: sev.text, border: `1px solid ${sev.border}` }}>{item.severity}</span>
                    </div>
                  </div>

                  {/* Action items */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {item.actions.map((action, ai) => {
                      const key = `${i}-${ai}`;
                      const isChecked = checked[key] || false;
                      return (
                        <button key={ai} onClick={() => toggleCheck(key)}
                          style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "8px 10px", borderRadius: 6, border: `1px solid ${isChecked ? t.checkedBorder : t.borderFaint}`, backgroundColor: isChecked ? t.checkedBg : t.hoverBg, cursor: "pointer", textAlign: "left", width: "100%", transition: "all 0.2s ease" }}
                          onMouseEnter={(e) => { if (!isChecked) { (e.currentTarget as HTMLElement).style.backgroundColor = t.hoverChecklist; (e.currentTarget as HTMLElement).style.borderColor = VIOLET.borderLight; } }}
                          onMouseLeave={(e) => { if (!isChecked) { (e.currentTarget as HTMLElement).style.backgroundColor = t.hoverBg; (e.currentTarget as HTMLElement).style.borderColor = t.borderFaint; } }}
                        >
                          <span style={{ width: 18, height: 18, borderRadius: 5, border: `1.5px solid ${isChecked ? t.checkboxCheckedBorder : t.checkboxUncheckedBorder}`, backgroundColor: isChecked ? t.checkboxCheckedBg : t.checkboxUncheckedBg, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1, transition: "all 0.2s ease" }}>
                            {isChecked ? (
                              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6L5 8.5L9.5 3.5" stroke={t.checkmark} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                            ) : (
                              <span style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: "transparent" }} />
                            )}
                          </span>
                          <span style={{ fontSize: 12, color: isChecked ? t.dimText : t.bodyText, lineHeight: 1.5, textDecoration: isChecked ? "line-through" : "none", transition: "color 0.2s ease", flex: 1 }}>{action}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer */}
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px solid ${t.border}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 10, color: t.mutedText }}>
              {completedItems === totalItems ? "✓ All items addressed" : `${totalItems - completedItems} item${totalItems - completedItems !== 1 ? "s" : ""} remaining`}
            </span>
            {completedItems > 0 && completedItems < totalItems && (
              <button onClick={() => setChecked({})} style={{ fontSize: 10, color: t.mutedText, backgroundColor: "transparent", border: "none", cursor: "pointer", textDecoration: "underline", padding: 0 }}>Reset all</button>
            )}
            {completedItems === totalItems && (
              <span style={{ padding: "3px 10px", fontSize: 10, fontWeight: 500, borderRadius: 4, backgroundColor: t.greenBadgeBg, color: t.greenText, border: `1px solid ${t.greenBadgeBorder}` }}>Ready for distribution</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}