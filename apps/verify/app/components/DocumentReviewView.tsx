// @ts-nocheck
"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback, useLayoutEffect } from "react";
import DocFindingPanel from "./DocFindingPanel";
import MarginIndicators from "./MarginIndicators";
import { useReviewStore } from "../stores/reviewStore";
import type { ExecutiveConsumerViewModel } from "@/app/lib/consumer/executiveViewModel";
import { getHighlightAnchor } from "@/app/lib/consumer/executiveViewModel";

interface DocumentReviewViewProps {
  text: string;
  result: any;
  compositeScore: number;
  enrichedSpans: any[];
  colors: any;
  severityColors: Record<string, { bg: string; border: string; text: string }>;
  plainEnglish: Record<string, { label: string; description: string; repair: string[] }>;
  highlightPhrasesRich: (text: string, spans: any[]) => any[];
  onSwitchToAnalysis: () => void;
  appliedRepairs: Map<number, any>;
  onApplyRepair?: (index: number) => void;
  viewMode?: "document" | "analysis";
  onFilterChange?: (filteredIds: string[] | undefined) => void;
  executiveView?: ExecutiveConsumerViewModel | null;
}

const FLASH_STYLE_ID = "highlight-flash-style";
function ensureFlashStyle() {
  if (typeof document === "undefined") return;
  if (document.getElementById(FLASH_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = FLASH_STYLE_ID;
  style.textContent = `
    @keyframes highlight-flash-anim {
      0% { outline: 2px solid #facc15; outline-offset: 2px; }
      100% { outline: none; outline-offset: 0; }
    }
    .highlight-flash {
      animation: highlight-flash-anim 1.2s ease-out forwards;
    }
  `;
  document.head.appendChild(style);
}

const ALL_SEVERITIES = ["CRITICAL", "HIGH", "MED", "LOW"] as const;
const ALL_CATEGORIES = [
  { key: "evidence", label: "EVIDENCE" },
  { key: "logic", label: "LOGIC" },
  { key: "credibility", label: "CREDIBILITY" },
  { key: "exposure", label: "EXPOSURE" },
  { key: "manipulation", label: "MANIPULATION" },
  { key: "structure", label: "STRUCTURE" },
] as const;

function HighlightTooltip({
  children, code, severity, label, severityColors, colors,
}: {
  children: React.ReactNode; code: string; severity: string; label: string;
  severityColors: any; colors: any;
}) {
  const [show, setShow] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const ref = useRef<HTMLSpanElement>(null);

  const handleEnter = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setPos({ x: rect.left + rect.width / 2, y: rect.top - 8 });
    }
    setShow(true);
  };

  const sc = severityColors[severity] || severityColors.LOW;

  return (
    <span ref={ref} onMouseEnter={handleEnter} onMouseLeave={() => setShow(false)} style={{ position: "relative" }}>
      {children}
      {show && (
        <div style={{
          position: "fixed", left: pos.x, top: pos.y,
          transform: "translate(-50%, -100%)", zIndex: 9999, pointerEvents: "none",
          maxWidth: 320, padding: "8px 12px", borderRadius: 6,
          background: colors.cardBg || "#fff",
          border: `1px solid ${sc.border || sc.text}`,
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)", fontSize: 11, lineHeight: 1.4,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
            <span style={{
              padding: "1px 6px", borderRadius: 3, fontSize: 9, fontWeight: 700,
              background: sc.bg, color: sc.text, border: `1px solid ${sc.border || sc.text}`,
              textTransform: "uppercase",
            }}>{severity}</span>
            <span style={{ fontWeight: 600, color: colors.text }}>{label}</span>
          </div>
          <div style={{ fontFamily: "'SF Mono', Monaco, monospace", fontSize: 9, color: colors.textDim }}>
            {code}
          </div>
        </div>
      )}
    </span>
  );
}

function FilterChip({ label, count, active, color, onClick, colors }: {
  label: string; count?: number; active: boolean; color?: string; onClick: () => void; colors: any;
}) {
  return (
    <button onClick={onClick} style={{
      padding: "3px 10px", borderRadius: 12,
      border: `1px solid ${active ? (color || colors.text) : (colors.border || "rgba(255,255,255,0.1)")}`,
      background: active ? `${color || colors.text}15` : "transparent",
      color: active ? (color || colors.text) : (colors.textDim || "#888"),
      fontSize: 10, fontWeight: 600, cursor: "pointer", transition: "all 0.15s",
      display: "inline-flex", alignItems: "center", gap: 4,
      fontFamily: "'SF Mono', Monaco, monospace", lineHeight: 1.4,
    }}>
      {label}
      {count != null && <span style={{ opacity: 0.7 }}>{count}</span>}
    </button>
  );
}

export default function DocumentReviewView({
  text, result, compositeScore, enrichedSpans, colors, severityColors,
  plainEnglish, highlightPhrasesRich: hlRich, onSwitchToAnalysis,
  appliedRepairs, onApplyRepair, viewMode, onFilterChange, executiveView,
}: DocumentReviewViewProps) {
  const selectedOccurrenceId = useReviewStore((s) => s.selectedOccurrenceId);
  const occurrenceMap = useReviewStore((s) => s.occurrenceMap);
  const occurrenceOrder = useReviewStore((s) => s.occurrenceOrder);
  const setSelectedOccurrenceId = useReviewStore((s) => s.setSelectedOccurrenceId);

  const [panelOpen, setPanelOpen] = useState(false);
  const [appliedOccFixes, setAppliedOccFixes] = useState<Set<string>>(new Set());
  const [scrollPct, setScrollPct] = useState(0);
  const docRef = useRef<HTMLDivElement>(null);
  const docContentRef = useRef<HTMLDivElement>(null);

  const [activeSeverities, setActiveSeverities] = useState<Set<string>>(new Set());
  const [activeCategories, setActiveCategories] = useState<Set<string>>(new Set());

  useEffect(() => { ensureFlashStyle(); }, []);

  useEffect(() => {
    // Populate review store — uses result.reasons as the store's native format
    // (result.reasons is derived from calibrated in the legacy projection)
    if (result?.reasons) {
      useReviewStore.getState().populate(result.reasons);
    }
    return () => { useReviewStore.getState().reset(); };
  }, [result]);

  const reasonForOccurrence = useMemo(() => {
    const map = new Map<string, { code: string; severity: string; why: string; tags?: string[] }>();
    // Chunk 5: Prefer executiveView for occurrence → reason mapping
    if (executiveView) {
      for (const row of executiveView.findings.all) {
        if (!map.has(row.id)) {
          map.set(row.id, { code: row.code, severity: row.severity, why: row.message || '', tags: [] });
        }
      }
      return map;
    }
    // Compatibility fallback: legacy reasons
    if (!result?.reasons) return map;
    for (const r of result.reasons) {
      if (!r.occurrences) continue;
      for (const occ of r.occurrences) {
        if (!map.has(occ.id)) {
          map.set(occ.id, { code: r.code, severity: r.severity, why: r.why, tags: r.tags });
        }
      }
    }
    return map;
  }, [result, executiveView]);

  const severityCounts = useMemo(() => {
    const counts: Record<string, number> = { CRITICAL: 0, HIGH: 0, MED: 0, LOW: 0 };
    // Prefer calibrated occurrence severity from executiveView
    if (executiveView) {
      for (const row of executiveView.findings.all) {
        counts[row.severity] = (counts[row.severity] || 0) + 1;
      }
      return counts;
    }
    if (!result?.reasons) return counts;
    for (const r of result.reasons) {
      if (r.occurrences?.length) counts[r.severity] = (counts[r.severity] || 0) + r.occurrences.length;
    }
    return counts;
  }, [result, executiveView]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    if (!result?.reasons) return counts;
    for (const r of result.reasons) {
      if (!r.tags || !r.occurrences?.length) continue;
      for (const tag of r.tags) counts[tag] = (counts[tag] || 0) + r.occurrences.length;
    }
    return counts;
  }, [result]);

  const isOccurrenceVisible = useCallback((occId: string) => {
    const reason = reasonForOccurrence.get(occId);
    if (!reason) return true;
    const sevMatch = activeSeverities.size === 0 || activeSeverities.has(reason.severity);
    const tags = reason.tags || [];
    const catMatch = activeCategories.size === 0 || tags.some((t) => activeCategories.has(t));
    return sevMatch && catMatch;
  }, [reasonForOccurrence, activeSeverities, activeCategories]);

  const anyFilterActive = activeSeverities.size > 0 || activeCategories.size > 0;

  useEffect(() => {
    if (!onFilterChange) return;
    if (!anyFilterActive) { onFilterChange(undefined); return; }
    const visibleIds: string[] = [];
    reasonForOccurrence.forEach((_, id) => { if (isOccurrenceVisible(id)) visibleIds.push(id); });
    onFilterChange(visibleIds);
  }, [activeSeverities, activeCategories, reasonForOccurrence, anyFilterActive, onFilterChange, isOccurrenceVisible]);

  const allFixes = useMemo(() => {
    const combined = new Set(appliedOccFixes);
    appliedRepairs?.forEach((_, idx) => {
      const reason = result?.reasons?.[idx];
      if (reason?.occurrences) {
        for (const occ of reason.occurrences) combined.add(occ.id);
      }
    });
    return combined;
  }, [appliedOccFixes, appliedRepairs, result]);

  const indexFixes = useMemo(() => {
    const s = new Set<number>();
    appliedRepairs?.forEach((_, key) => s.add(key));
    if (result?.reasons) {
      result.reasons.forEach((r: any, idx: number) => {
        if (r.occurrences?.every((o: any) => appliedOccFixes.has(o.id))) s.add(idx);
      });
    }
    return s;
  }, [appliedOccFixes, appliedRepairs, result]);

  useEffect(() => {
    const el = docRef.current;
    if (!el) return;
    const handler = () => {
      const pct = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
      setScrollPct(Math.min(1, Math.max(0, pct)));
    };
    el.addEventListener("scroll", handler);
    return () => el.removeEventListener("scroll", handler);
  }, []);

  const openFinding = (occId: string) => { setSelectedOccurrenceId(occId); setPanelOpen(true); };
  const closeFinding = () => { setPanelOpen(false); setSelectedOccurrenceId(null); };

  const applyFix = (occurrenceId: string) => {
    setAppliedOccFixes((prev) => new Set([...prev, occurrenceId]));
    if (onApplyRepair && result?.reasons) {
      const idx = result.reasons.findIndex((r: any) => r.occurrences?.some((o: any) => o.id === occurrenceId));
      if (idx >= 0) onApplyRepair(idx);
    }
  };

  const lastFlashedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedOccurrenceId || selectedOccurrenceId === lastFlashedRef.current) return;
    lastFlashedRef.current = selectedOccurrenceId;
    const timer = setTimeout(() => {
      const el = document.querySelector(`[data-occurrence-id="${selectedOccurrenceId}"]`);
      if (!el) return;
      el.classList.remove("highlight-flash");
      void (el as HTMLElement).offsetWidth;
      el.classList.add("highlight-flash");
      const cleanup = () => { el.classList.remove("highlight-flash"); };
      el.addEventListener("animationend", cleanup, { once: true });
    }, 100);
    return () => clearTimeout(timer);
  }, [selectedOccurrenceId]);

  useEffect(() => {
    if (viewMode && viewMode !== "document") return;
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        useReviewStore.getState().selectNext();
        if (!panelOpen && useReviewStore.getState().selectedOccurrenceId) setPanelOpen(true);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        useReviewStore.getState().selectPrevious();
        if (!panelOpen && useReviewStore.getState().selectedOccurrenceId) setPanelOpen(true);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [viewMode, panelOpen]);

  const paragraphs = result.document_map
    ? result.document_map.paragraphs.map((p: any) => p.text)
    : text.split("\n\n");

  const paragraphFindings = useMemo(() => {
    const map: Record<number, Array<{ reason: any; reasonIndex: number }>> = {};

    // Chunk 5: When executiveView is available, use boundary evidence spans
    // with honest anchoring (sentence-index or char-offset) instead of
    // substring heuristics.
    if (executiveView) {
      const docMap = result?.document_map;
      // Build sentence → paragraph index lookup from document_map
      const sentenceToParagraph = new Map<number, number>();
      if (docMap?.sentences) {
        for (const s of docMap.sentences) {
          sentenceToParagraph.set(s.sentence_index, s.paragraph_index);
        }
      }

      // Map each calibrated occurrence to paragraphs via its evidence spans
      const reasons = result?.reasons ?? [];
      for (let rIdx = 0; rIdx < reasons.length; rIdx++) {
        const reason = reasons[rIdx];
        const viewRow = executiveView.findings.all.find(
          (r) => r.code === reason.code && r.evidenceSpans.length > 0
        );
        const spans = viewRow?.evidenceSpans ?? [];

        for (const span of spans) {
          const anchor = getHighlightAnchor(span);
          let pIdx: number | null = null;

          if (anchor.mode === "sentence") {
            pIdx = sentenceToParagraph.get(anchor.sentenceIndex) ?? null;
          } else if (anchor.mode === "char" && docMap?.paragraphs) {
            // Find paragraph by char offset range
            let charPos = 0;
            for (let pi = 0; pi < paragraphs.length; pi++) {
              const pEnd = charPos + paragraphs[pi].length;
              if (anchor.start >= charPos && anchor.start < pEnd) {
                pIdx = pi;
                break;
              }
              charPos = pEnd + 2; // account for paragraph separator
            }
          }

          if (pIdx != null && pIdx >= 0) {
            if (!map[pIdx]) map[pIdx] = [];
            if (!map[pIdx].some((f) => f.reasonIndex === rIdx)) {
              map[pIdx].push({ reason, reasonIndex: rIdx });
            }
          }
        }

        // Fallback: if no spans matched any paragraph, use text matching
        // (limited to exact occurrence text, not arbitrary evidence strings)
        if (spans.length === 0 && reason.occurrences?.length) {
          for (const occ of reason.occurrences) {
            if (!occ.text || occ.text.length < 10) continue;
            const searchStr = occ.text.toLowerCase().slice(0, Math.min(40, occ.text.length));
            for (let pi = 0; pi < paragraphs.length; pi++) {
              if (paragraphs[pi].toLowerCase().includes(searchStr)) {
                if (!map[pi]) map[pi] = [];
                if (!map[pi].some((f) => f.reasonIndex === rIdx)) {
                  map[pi].push({ reason, reasonIndex: rIdx });
                }
                break;
              }
            }
          }
        }
      }
    } else {
      // Legacy fallback: substring matching (pre-calibrated path)
      paragraphs.forEach((p: string, pIdx: number) => {
        const finds: Array<{ reason: any; reasonIndex: number }> = [];
        (result?.reasons ?? []).forEach((r: any, rIdx: number) => {
          const textsToMatch: string[] = [];
          if (r.occurrences?.length) r.occurrences.forEach((occ: any) => { if (occ.text) textsToMatch.push(occ.text); });
          if (textsToMatch.length === 0 && r.evidence) textsToMatch.push(...r.evidence);
          for (const ev of textsToMatch) {
            const searchStr = ev.toLowerCase().slice(0, Math.min(40, ev.length));
            if (searchStr.length >= 10 && p.toLowerCase().includes(searchStr)) {
              if (!finds.some(f => f.reasonIndex === rIdx)) finds.push({ reason: r, reasonIndex: rIdx });
              break;
            }
          }
        });
        if (finds.length > 0) map[pIdx] = finds;
      });
    }
    return map;
  }, [text, result?.reasons, result?.document_map, executiveView, paragraphs]);

  const toggleSeverity = (sev: string) => {
    setActiveSeverities((prev) => { const next = new Set(prev); if (next.has(sev)) next.delete(sev); else next.add(sev); return next; });
  };
  const toggleCategory = (cat: string) => {
    setActiveCategories((prev) => { const next = new Set(prev); if (next.has(cat)) next.delete(cat); else next.add(cat); return next; });
  };
  const clearFilters = () => { setActiveSeverities(new Set()); setActiveCategories(new Set()); };

  const renderParagraph = (para: string, pIdx: number) => {
    const findings = paragraphFindings[pIdx] || [];
    const hasFindings = findings.length > 0;

    // Only show flagged findings — not fixed ones
    const activeFindings = findings.filter((f) => !indexFixes.has(f.reasonIndex));
    const hasActiveFindings = activeFindings.length > 0;

    const severityOrder: Record<string, number> = { CRITICAL: 0, HIGH: 1, MED: 2, LOW: 3 };
    const topFinding = hasActiveFindings
      ? activeFindings.reduce((a, b) => (severityOrder[a.reason.severity] ?? 4) < (severityOrder[b.reason.severity] ?? 4) ? a : b)
      : null;
    const topSeverity = topFinding?.reason.severity;
    const sc = topSeverity ? severityColors[topSeverity] : null;

    const trimmed = para.trim();
    const isSeparator = /^[─━─]{5,}/.test(trimmed) || /^[-_=]{5,}$/.test(trimmed);
    if (isSeparator) return <div key={pIdx} style={{ borderBottom: `1px solid ${colors.border}`, margin: "16px 0 16px 32px" }} />;

    const isHeading = /^\d+\.\s/.test(trimmed);
    const isTitle = trimmed === trimmed.toUpperCase() && trimmed.length < 60 && trimmed.length > 3 && !trimmed.includes("•");
    const isMeta = /^(Principal Investigator|Project|Company):/.test(trimmed);
    const paraSegments = hlRich(para, enrichedSpans);

    return (
      <div
        key={pIdx}
        style={{
          position: "relative",
          // Only apply left border + background for active (unfixed) findings
          padding: hasActiveFindings ? "6px 8px" : "1px 0",
          marginLeft: 32,
          borderLeft: hasActiveFindings ? `3px solid ${sc!.text}` : "3px solid transparent",
          background: hasActiveFindings ? sc!.bg : "transparent",
          borderRadius: hasActiveFindings ? "0 4px 4px 0" : 0,
          transition: "all 0.2s",
          cursor: hasActiveFindings ? "pointer" : "default",
          marginBottom: 3,
        }}
        onClick={hasActiveFindings ? () => {
          const firstOccId = activeFindings[0].reason.occurrences?.[0]?.id;
          if (firstOccId) openFinding(firstOccId);
        } : undefined}
      >
        <div style={{
          fontSize: (isHeading || isTitle) ? 15 : 13.5,
          fontWeight: (isHeading || isTitle) ? 700 : isMeta ? 500 : 400,
          lineHeight: 1.7,
          color: (isHeading || isTitle) ? colors.text : isMeta ? colors.textMuted : (colors.textBody || colors.text),
          fontFamily: isMeta ? "'SF Mono', Monaco, monospace" : "inherit",
          whiteSpace: "pre-wrap", wordBreak: "break-word",
        }}>
          {paraSegments.map((seg: any, sIdx: number) => {
            if (!seg.highlighted || !seg.spans?.length) {
              return <span key={sIdx}>{seg.text}</span>;
            }
            const topSpan = seg.spans[0];
            const ssc = severityColors[topSpan.severity] || severityColors.LOW;
            const occId = topSpan.occurrenceId;
            const isSegFixed = occId ? allFixes.has(occId) : false;

            // Fixed spans render as plain text — no highlight, no background
            if (isSegFixed) {
              return <span key={sIdx}>{seg.text}</span>;
            }

            const pe = plainEnglish[topSpan.code];
            const label = pe?.label || topSpan.code;
            const occVisible = occId ? isOccurrenceVisible(occId) : true;

            return (
              <HighlightTooltip
                key={sIdx}
                code={topSpan.code}
                severity={topSpan.severity}
                label={label}
                severityColors={severityColors}
                colors={colors}
              >
                <span
                  data-occurrence-id={occId || undefined}
                  style={{
                    backgroundColor: ssc.bg,
                    borderBottom: `2px solid ${ssc.text}`,
                    borderRadius: 2, padding: "1px 2px", cursor: "pointer",
                    transition: "background-color 0.2s, opacity 0.2s",
                    opacity: occVisible ? 1 : 0.2,
                  }}
                  onClick={(e) => { e.stopPropagation(); if (occId) openFinding(occId); }}
                >
                  {seg.text}
                </span>
              </HighlightTooltip>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div suppressHydrationWarning style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      {/* Scroll progress bar */}
      <div style={{ height: 2, background: colors.borderLight || "rgba(0,0,0,0.05)", flexShrink: 0 }}>
        <div style={{ height: 2, background: colors.text, borderRadius: 1, width: `${scrollPct * 100}%`, transition: "width 0.1s" }} />
      </div>

      {/* Document body */}
      <div ref={docRef} style={{ flex: 1, overflow: "auto", padding: "12px 0", position: "relative" }}>
        <div
          ref={docContentRef}
          style={{
            position: "relative",
            margin: "0 auto", padding: "16px 8px 16px 20px",
            background: colors.cardBg, border: `1px solid ${colors.border}`,
            borderRadius: 6, boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
          }}
        >
          <MarginIndicators
            containerRef={docContentRef}
            colors={colors}
            severityColors={severityColors}
            reasonForOccurrence={reasonForOccurrence}
            activeSeverities={activeSeverities}
            activeCategories={activeCategories}
          />
          {paragraphs.map((p, i) => renderParagraph(p, i))}
        </div>
      </div>

      {/* Finding panel */}
      {panelOpen && selectedOccurrenceId && (
        <DocFindingPanel
          selectedOccurrenceId={selectedOccurrenceId}
          occurrenceMap={occurrenceMap}
          occurrenceOrder={occurrenceOrder}
          onClose={closeFinding}
          onApplyFix={applyFix}
          appliedFixes={allFixes}
          plainEnglish={plainEnglish}
          colors={colors}
          severityColors={severityColors}
          reasonForOccurrence={reasonForOccurrence}
        />
      )}
    </div>
  );
}