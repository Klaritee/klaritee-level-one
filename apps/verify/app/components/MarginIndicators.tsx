// @ts-nocheck
"use client";

import React, { useState, useLayoutEffect, useCallback, useMemo } from "react";
import { useReviewStore } from "../stores/reviewStore";

interface IndicatorPos {
  id: string;
  y: number;
  height: number;
  severity: string;
  code: string;
}

interface MarginIndicatorsProps {
  containerRef: React.RefObject<HTMLDivElement>;
  colors: any;
  severityColors: Record<string, { bg: string; border: string; text: string }>;
  reasonForOccurrence: Map<string, { code: string; severity: string; why: string; tags?: string[] }>;
  activeSeverities: Set<string>;
  activeCategories: Set<string>;
}

const INDICATOR_SEVERITIES = new Set(["CRITICAL", "HIGH", "MED"]);

const BAR_WIDTH = 6;
const BAR_MIN_HEIGHT = 24;
const COLUMN_WIDTH = 16;
const CLUSTER_THRESHOLD = 8;
const CLUSTER_OFFSET = 4;

export default function MarginIndicators({
  containerRef,
  colors,
  severityColors,
  reasonForOccurrence,
  activeSeverities,
  activeCategories,
}: MarginIndicatorsProps) {
  const selectedOccurrenceId = useReviewStore((s) => s.selectedOccurrenceId);
  const setSelectedOccurrenceId = useReviewStore((s) => s.setSelectedOccurrenceId);
  const [positions, setPositions] = useState<IndicatorPos[]>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const measure = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    const spans = container.querySelectorAll("[data-occurrence-id]");
    const seen = new Set<string>();
    const next: IndicatorPos[] = [];

    spans.forEach((el) => {
      const id = el.getAttribute("data-occurrence-id");
      if (!id || seen.has(id)) return;
      seen.add(id);

      const rect = el.getBoundingClientRect();
      const y = rect.top - containerRect.top + container.scrollTop;
      const height = Math.max(BAR_MIN_HEIGHT, rect.height);
      const reason = reasonForOccurrence.get(id);
      if (!reason) return;

      if (!INDICATOR_SEVERITIES.has(reason.severity)) return;
      next.push({ id, y, height, severity: reason.severity, code: reason.code });
    });

    setPositions(next);
  }, [containerRef, reasonForOccurrence]);

  // Measure after render
  useLayoutEffect(() => {
    // Delay slightly to ensure DOM is painted
    const raf = requestAnimationFrame(() => measure());
    return () => cancelAnimationFrame(raf);
  }, [measure]);

  // ResizeObserver on container
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => measure());
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [containerRef, measure]);

  // Remeasure when filters change
  useLayoutEffect(() => {
    requestAnimationFrame(() => measure());
  }, [activeSeverities, activeCategories, measure]);

  // Apply cluster offsets
  const clustered = useMemo(() => {
    const sorted = [...positions].sort((a, b) => a.y - b.y);
    const result: Array<IndicatorPos & { xOffset: number }> = [];
    let clusterStart = 0;

    for (let i = 0; i < sorted.length; i++) {
      if (i === 0 || Math.abs(sorted[i].y - sorted[clusterStart].y) > CLUSTER_THRESHOLD) {
        clusterStart = i;
      }
      const indexInCluster = i - clusterStart;
      result.push({ ...sorted[i], xOffset: indexInCluster * CLUSTER_OFFSET });
    }
    return result;
  }, [positions]);

  const isActive = useCallback((id: string) => {
    const reason = reasonForOccurrence.get(id);
    if (!reason) return false;
    const sevMatch = activeSeverities.size === 0 || activeSeverities.has(reason.severity);
    const tags = reason.tags || [];
    const catMatch = activeCategories.size === 0 || tags.some((t) => activeCategories.has(t));
    return sevMatch && catMatch;
  }, [reasonForOccurrence, activeSeverities, activeCategories]);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: COLUMN_WIDTH,
        height: "100%",
        pointerEvents: "none",
        zIndex: 10,
      }}
    >
      {clustered.map((pos) => {
        const active = isActive(pos.id);
        const selected = selectedOccurrenceId === pos.id;
        const sc = severityColors[pos.severity] || severityColors.LOW;

        return (
          <div
            key={pos.id}
            onMouseEnter={(e) => {
              setHoveredId(pos.id);
              setTooltipPos({ x: e.clientX, y: e.clientY });
            }}
            onMouseLeave={() => setHoveredId(null)}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedOccurrenceId(pos.id);
            }}
            style={{
              position: "absolute",
              top: pos.y,
              left: selected ? pos.xOffset : pos.xOffset + 2,
              width: BAR_WIDTH,
              height: BAR_MIN_HEIGHT,
              backgroundColor: sc.text,
              borderRadius: 2,
              opacity: active ? 1 : 0.15,
              cursor: "pointer",
              pointerEvents: "auto",
              transition: "opacity 0.15s, border-left 0.15s",
              borderLeft: selected ? `2px solid ${colors.text || "#fff"}` : "none",
            }}
          />
        );
      })}

      {/* Tooltip */}
      {hoveredId && (() => {
        const reason = reasonForOccurrence.get(hoveredId);
        if (!reason) return null;
        const sc = severityColors[reason.severity] || severityColors.LOW;
        return (
          <div
            style={{
              position: "fixed",
              left: tooltipPos.x + 12,
              top: tooltipPos.y - 10,
              zIndex: 9999,
              pointerEvents: "none",
              padding: "6px 10px",
              borderRadius: 4,
              background: colors.cardBg || "#1a1a2e",
              border: `1px solid ${sc.border || sc.text}`,
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
              fontSize: 10,
              fontFamily: "'SF Mono', Monaco, monospace",
              whiteSpace: "nowrap",
              color: sc.text,
              fontWeight: 600,
            }}
          >
            {reason.severity} – {reason.code}
          </div>
        );
      })()}
    </div>
  );
}