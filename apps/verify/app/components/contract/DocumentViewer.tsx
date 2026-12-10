"use client";

import React, { useEffect, useMemo, useRef } from "react";
import type { ContractFinding, Section } from "@/app/lib/verify/lenses/contract/types";
import { buildHighlightMap, type HighlightSpan } from "./workspaceUtils";
import styles from "@/app/styles/contracts.module.css";

export default function DocumentViewer({
  documentText,
  findings,
  sections,
  activeSection,
  onSpanClick,
  onSectionClick,
}: {
  documentText: string;
  findings: ContractFinding[];
  sections: Section[];
  activeSection?: number;
  onSpanClick?: (finding: ContractFinding) => void;
  onSectionClick?: (sectionIndex: number) => void;
}) {
  const sectionRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const highlights = useMemo(() => buildHighlightMap(findings), [findings]);

  useEffect(() => {
    if (activeSection !== undefined) {
      sectionRefs.current.get(activeSection)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeSection]);

  const renderWithHighlights = (text: string, scopedHighlights: HighlightSpan[]) => {
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    for (const highlight of scopedHighlights) {
      const start = Math.max(highlight.start, cursor);
      const end = Math.min(highlight.end, text.length);
      if (start >= end) continue;
      if (start > cursor) nodes.push(text.slice(cursor, start));
      const isMed = highlight.severity === "MED";
      const isLow = highlight.severity === "LOW";
      nodes.push(
        <mark
          key={`${highlight.start}-${highlight.end}-${highlight.finding.code}`}
          style={{
            background: "transparent",
            color: "#6b6560",
            borderBottom: `2px solid ${isLow ? "#52b788" : isMed ? "#e8b84b" : "#b5722a"}`,
            borderRadius: 2,
            padding: "1px 0",
            cursor: "pointer",
            transition: "background 0.1s",
          }}
          onClick={() => onSpanClick?.(highlight.finding)}
          onMouseEnter={(event) => {
            event.currentTarget.style.background = isMed ? "#fef9e7" : isLow ? "transparent" : "#fdf3e7";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.background = "transparent";
          }}
        >
          {text.slice(start, end)}
        </mark>,
      );
      cursor = end;
    }
    if (cursor < text.length) nodes.push(text.slice(cursor));
    return nodes;
  };

  return (
    <div style={{ background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 12, overflow: "hidden" }}>
      <div className={styles.contractScroll} style={{ padding: "28px 32px", fontSize: 14, lineHeight: 1.9, color: "#6b6560", maxHeight: 620, overflowY: "auto" }}>
        {sections.length === 0 ? (
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{renderWithHighlights(documentText, highlights)}</p>
        ) : sections.map((section, index) => {
          const sectionStart = section.sourceSpan.start;
          const sectionEnd = section.sourceSpan.end;
          const sectionText = documentText.slice(sectionStart, sectionEnd);
          const scoped = highlights
            .filter((h) => h.start < sectionEnd && h.end > sectionStart)
            .map((h) => ({ ...h, start: Math.max(0, h.start - sectionStart), end: Math.min(sectionEnd, h.end) - sectionStart }))
            .filter((h) => h.end > h.start);
          return (
            <div
              key={section.id}
              ref={(node) => { if (node) sectionRefs.current.set(index, node); }}
              onClick={() => onSectionClick?.(index)}
              style={{ marginBottom: 16, cursor: "pointer" }}
            >
              <div style={{
                fontFamily: '"DM Sans", sans-serif',
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.8px",
                textTransform: "uppercase",
                color: "#9c9484",
                marginBottom: 8,
                marginTop: index === 0 ? 0 : 20,
              }}>
                {section.number} {section.title}
              </div>
              <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{renderWithHighlights(sectionText, scoped)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}