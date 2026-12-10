"use client";

import React from "react";
import type { ContractFinding, Section } from "@/app/lib/verify/lenses/contract/types";
import DocumentViewer from "./DocumentViewer";
import FindingDetailPanel from "./FindingDetailPanel";

export default function ContractWorkspace({
  documentText,
  findings,
  sections,
  activeSection,
  activeFinding,
  onFindingSelect,
  onFindingClose,
  onJumpToSpan,
  onSectionSelect,
}: {
  documentText: string;
  findings: ContractFinding[];
  sections: Section[];
  activeSection?: number;
  activeFinding: ContractFinding | null;
  onFindingSelect: (finding: ContractFinding) => void;
  onFindingClose: () => void;
  onJumpToSpan: (start: number) => void;
  onSectionSelect: (sectionIndex: number) => void;
}) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: "1fr 320px",
      gap: 20,
      alignItems: "start",
    }}>
      {/* Document — full width left */}
      <DocumentViewer
        documentText={documentText}
        findings={findings}
        sections={sections}
        activeSection={activeSection}
        onSpanClick={onFindingSelect}
        onSectionClick={onSectionSelect}
      />

      {/* Finding Detail — right */}
      <div style={{
        background: "#ffffff",
        border: "1px solid #e2ddd4",
        borderRadius: 8,
        overflow: "hidden",
        position: "sticky",
        top: 78,
      }}>
        {activeFinding ? (
          <FindingDetailPanel
            finding={activeFinding}
            onClose={onFindingClose}
            onJumpToSpan={onJumpToSpan}
          />
        ) : (
          <div style={{ padding: "32px 20px", textAlign: "center" }}>
            <div style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 28,
              color: "#c8c0b0",
              marginBottom: 12,
            }}>◇</div>
            <div style={{
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "1px",
              textTransform: "uppercase",
              color: "#9c9484",
              marginBottom: 12,
            }}>
              Finding Detail
            </div>
            <div style={{ fontSize: 12, color: "#9c9484", lineHeight: 1.6 }}>
              Click any highlighted clause to see its finding and recommended action.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}