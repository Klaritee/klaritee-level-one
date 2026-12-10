"use client";

import React, { useMemo } from "react";
import type { EnrichedContractFinding } from "@/app/lib/verify/lenses/contract/types";
import { CONTRACT_DETECTOR_MAP } from "@/app/lib/verify/lenses/contract/detectors/registry";
import { buildHighlightMap, type HighlightSpan } from "./workspaceUtils";
import styles from "@/app/styles/contracts.module.css";

export default function FindingDetailPanel({
  finding,
  onClose,
  onJumpToSpan,
}: {
  finding: EnrichedContractFinding | null;
  onClose: () => void;
  onJumpToSpan?: (start: number) => void;
}) {
  const detector = finding ? CONTRACT_DETECTOR_MAP.get(finding.code) : null;
  const occurrence = finding?.occurrences[0] ?? null;
  const highlights = useMemo(() => (finding ? buildHighlightMap([finding]) : []), [finding]);

  if (!finding) return null;

  const renderText = (text: string, scopedHighlights: HighlightSpan[]) => {
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    scopedHighlights.forEach((highlight, index) => {
      const start = Math.max(highlight.start, cursor);
      const end = Math.min(highlight.end, text.length);
      if (start > cursor) nodes.push(text.slice(cursor, start));
      if (end > start) {
        const isActive = index === 0;
        nodes.push(
          <span
            key={`${highlight.start}-${highlight.end}-${highlight.finding.code}`}
            style={{
              borderBottom: `2px solid ${isActive ? "#b5722a" : "#e8b84b"}`,
              background: isActive ? "#fdf3e7" : "transparent",
              borderRadius: 2,
              padding: isActive ? "2px 1px" : "1px 0",
              opacity: isActive ? 1 : 0.7,
            }}
          >
            {text.slice(start, end)}
          </span>,
        );
      }
      cursor = Math.max(cursor, end);
    });
    if (cursor < text.length) nodes.push(text.slice(cursor));
    return nodes;
  };

  const clauseText = occurrence?.text ?? "";

  return (
    <div style={{ padding: "20px 20px 28px", display: "flex", flexDirection: "column", gap: 16 }}>

      {/* Category pill + title */}
      <div style={{ padding: "12px 14px", background: "#fdf3e7", border: "1px solid #f0d4a8", borderRadius: 8 }}>
        <div style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.7px",
          textTransform: "uppercase" as const,
          color: "#b5722a",
          marginBottom: 4,
        }}>
          {finding.contractCategory}
        </div>
        <div style={{
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: 16,
          fontWeight: 600,
          color: "#1a1814",
          lineHeight: 1.35,
        }}>
          {detector?.title ?? finding.code}
        </div>
      </div>

      {/* Why / description body */}
      <div style={{
        fontSize: 13,
        lineHeight: 1.75,
        color: "#5c5748",
        fontFamily: '"DM Sans", sans-serif',
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}>
        {finding.why && <p style={{ margin: 0 }}>{finding.why}</p>}
        {detector?.description && (
          <p style={{ margin: 0 }}>
            <strong style={{ color: "#1a1814", fontWeight: 600 }}>Why this matters:</strong>{" "}
            {detector.description}
          </p>
        )}
      </div>

      {/* Recommended ask */}
      {occurrence?.repair?.replacement && (
        <div style={{ background: "#f3f7f3", border: "1px solid #c8ddc8", borderRadius: 8, padding: "12px 14px" }}>
          <div style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.7px",
            textTransform: "uppercase" as const,
            color: "#4a7c59",
            marginBottom: 6,
          }}>
            Recommended Ask
          </div>
          <div style={{ fontSize: 12, lineHeight: 1.65, color: "#3d5c3d" }}>
            {occurrence.repair.replacement}
          </div>
        </div>
      )}

      {/* Clause snippet with highlights */}
      {clauseText && (
        <div style={{
          fontSize: 13,
          lineHeight: 1.8,
          color: "#6b6560",
          fontFamily: '"DM Sans", sans-serif',
          borderTop: "1px solid #e8e2d8",
          paddingTop: 14,
        }}>
          {renderText(clauseText, highlights)}
        </div>
      )}

      {/* View in Document */}
      {occurrence && (
        <button
          type="button"
          onClick={() => onJumpToSpan?.(occurrence.start)}
          style={{
            alignSelf: "flex-start",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            borderRadius: 7,
            border: "1px solid #e4dfd5",
            background: "#ffffff",
            fontSize: 13,
            fontWeight: 500,
            color: "#6b6560",
            cursor: "pointer",
          }}
        >
          View in Document
        </button>
      )}
    </div>
  );
}