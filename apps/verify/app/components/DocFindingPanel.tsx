// @ts-nocheck
"use client";

import React from "react";
import type { Occurrence } from "@/engine/config/types";
import { useReviewStore } from "../stores/reviewStore";

interface DocFindingPanelProps {
  selectedOccurrenceId: string | null;
  occurrenceMap: Map<string, Occurrence>;
  occurrenceOrder: string[];
  onClose: () => void;
  onApplyFix: (occurrenceId: string) => void;
  appliedFixes: Set<string>;
  plainEnglish: Record<string, { label: string; description: string; repair: string[] }>;
  colors: any;
  severityColors: Record<string, { bg: string; border: string; text: string }>;
  // Reason metadata lookup: occurrenceId -> reason
  reasonForOccurrence: Map<string, { code: string; severity: string; why: string; tags?: string[] }>;
}

function Section({ label, children, colors }: { label: string; children: React.ReactNode; colors: any }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <span style={{
        fontSize: 11, fontWeight: 600, color: colors.textDim,
        letterSpacing: "0.06em", textTransform: "uppercase",
        display: "block", marginBottom: 8,
      }}>
        {label}
      </span>
      {children}
    </div>
  );
}

export default function DocFindingPanel({
  selectedOccurrenceId, occurrenceMap, occurrenceOrder, onClose,
  onApplyFix, appliedFixes, plainEnglish, colors, severityColors,
  reasonForOccurrence,
}: DocFindingPanelProps) {
  const occ = selectedOccurrenceId ? occurrenceMap.get(selectedOccurrenceId) : null;
  if (!occ) return null;

  const reason = selectedOccurrenceId ? reasonForOccurrence.get(selectedOccurrenceId) : null;
  if (!reason) return null;

  const pe = plainEnglish[reason.code] || { label: reason.code, description: reason.why, repair: [] };
  const sc = severityColors[reason.severity] || severityColors.LOW;

  const currentIndex = occurrenceOrder.indexOf(selectedOccurrenceId!);
  const total = occurrenceOrder.length;
  const isFirst = currentIndex <= 0;
  const isLast = currentIndex >= total - 1;
  const isFixed = appliedFixes.has(selectedOccurrenceId!);
  const passColors = colors.pass;

  return (
    <>
      {/* Overlay */}
      <div
        onClick={onClose}
        style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.12)", zIndex: 90,
          cursor: "pointer",
        }}
      />

      {/* Panel */}
      <div suppressHydrationWarning style={{
        position: "fixed", top: 0, right: 0, bottom: 0, width: 440, zIndex: 100,
        background: colors.bg || "#FAF9F6",
        borderLeft: `1px solid ${colors.border}`,
        boxShadow: "-4px 0 24px rgba(0,0,0,0.08)",
        display: "flex", flexDirection: "column", overflow: "hidden",
        animation: "docPanelSlideIn 0.25s ease forwards",
      }}>
        {/* Header */}
        <div style={{ padding: "20px 24px 16px", borderBottom: `1px solid ${colors.border}`, flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <span style={{
              padding: "3px 12px", borderRadius: 4, fontSize: 11, fontWeight: 700,
              background: isFixed ? passColors.text : sc.text, color: "#fff",
            }}>
              {isFixed ? "FIXED" : reason.severity}
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: colors.textDim }}>
                {currentIndex + 1} of {total}
              </span>
              <button
                onClick={onClose}
                style={{
                  background: "none", border: "none", fontSize: 20, color: colors.textDim,
                  cursor: "pointer", width: 28, height: 28, display: "flex",
                  alignItems: "center", justifyContent: "center", borderRadius: 6,
                }}
              >×</button>
            </div>
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 700, color: colors.text, margin: 0, lineHeight: 1.3 }}>
            {pe.label}
          </h3>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: "auto", padding: "20px 24px" }}>
          <Section label="Issue" colors={colors}>
            <p style={{ fontSize: 14, color: colors.textMuted, lineHeight: 1.65, margin: 0 }}>
              {pe.description}
            </p>
          </Section>

          <Section label="Flagged Text" colors={colors}>
            <div style={{
              padding: "12px 16px", background: sc.bg,
              borderLeft: `3px solid ${sc.text}`,
              borderRadius: "0 6px 6px 0", fontSize: 14,
              color: colors.textMuted, lineHeight: 1.6,
              fontStyle: "italic",
            }}>
              &ldquo;{occ.text.length > 300 ? occ.text.slice(0, 300) + "\u2026" : occ.text}&rdquo;
            </div>
          </Section>

          <Section label="Why This Matters" colors={colors}>
            <p style={{ fontSize: 13, color: colors.textDim, lineHeight: 1.6, margin: 0 }}>
              {reason.why}
            </p>
          </Section>

          {pe.repair.length > 0 && (
            <Section label="Suggested Repairs" colors={colors}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {pe.repair.map((r: string, i: number) => (
                  <div key={i} style={{
                    padding: "10px 14px",
                    background: isFixed ? passColors.bg : (colors.altCardBg || "rgba(0,0,0,0.02)"),
                    border: `1px solid ${isFixed ? passColors.border : colors.borderLight}`,
                    borderRadius: 8, fontSize: 13, color: colors.textMuted, lineHeight: 1.5,
                  }}>
                    {r}
                  </div>
                ))}
              </div>
              {!isFixed && (
                <button
                  onClick={() => onApplyFix(selectedOccurrenceId!)}
                  style={{
                    marginTop: 12, padding: "10px 20px",
                    background: passColors.text, color: "#fff",
                    border: "none", borderRadius: 6, fontSize: 13,
                    fontWeight: 600, cursor: "pointer",
                    transition: "background 0.15s",
                  }}
                >
                  Apply Fix
                </button>
              )}
              {isFixed && (
                <div style={{
                  marginTop: 12, display: "flex", alignItems: "center", gap: 6,
                  color: passColors.text, fontSize: 13, fontWeight: 600,
                }}>
                  ✓ Fix applied
                </div>
              )}
            </Section>
          )}

          <Section label="Reason Code" colors={colors}>
            <code style={{
              fontSize: 12, color: colors.textDim,
              fontFamily: "'SF Mono', Monaco, monospace",
              background: colors.borderLight || "rgba(0,0,0,0.04)",
              padding: "3px 8px", borderRadius: 4,
            }}>
              {reason.code}
            </code>
          </Section>

          {reason.tags && reason.tags.length > 0 && (
            <Section label="Tags" colors={colors}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {reason.tags.map((tag: string, i: number) => (
                  <span key={i} style={{
                    padding: "2px 8px", borderRadius: 4, fontSize: 11,
                    background: colors.borderLight, color: colors.textDim,
                  }}>
                    {tag}
                  </span>
                ))}
              </div>
            </Section>
          )}
        </div>

        {/* Footer navigation */}
        <div style={{
          padding: "12px 24px", borderTop: `1px solid ${colors.border}`,
          display: "flex", justifyContent: "space-between", flexShrink: 0,
        }}>
          <button
            onClick={() => useReviewStore.getState().selectPrevious()}
            disabled={isFirst}
            style={{
              padding: "8px 16px", border: `1px solid ${colors.border}`,
              borderRadius: 6, background: "transparent", fontSize: 13,
              color: isFirst ? colors.textDim : colors.text,
              cursor: isFirst ? "default" : "pointer",
              opacity: isFirst ? 0.4 : 1,
              fontFamily: "inherit",
            }}
          >
            ← Previous
          </button>
          <button
            onClick={() => useReviewStore.getState().selectNext()}
            disabled={isLast}
            style={{
              padding: "8px 16px", border: `1px solid ${colors.border}`,
              borderRadius: 6, background: "transparent", fontSize: 13,
              color: isLast ? colors.textDim : colors.text,
              cursor: isLast ? "default" : "pointer",
              opacity: isLast ? 0.4 : 1,
              fontFamily: "inherit",
            }}
          >
            Next →
          </button>
        </div>
      </div>

      <style>{`
        @keyframes docPanelSlideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
      `}</style>
    </>
  );
}
