"use client";

import React from "react";
import type { ContractFinding } from "@/app/lib/verify/lenses/contract/types";
import type { ContractScoreOutput } from "@/app/lib/verify/lenses/contract/scoring/scoreContractLens";

export default function ContractActionBanner({
  score,
  findings,
  onOpenFindings,
}: {
  score: ContractScoreOutput;
  findings: ContractFinding[];
  onOpenFindings: () => void;
}) {
  const criticalCount = score.criticalCount ?? 0;
  const highCount = score.highCount ?? 0;
  const totalActionable = criticalCount + highCount;
  const hasCritical = criticalCount > 0;

  return (
    <div style={{
      background: "#ffffff",
      border: "1px solid #e2ddd4",
      borderRadius: 10,
      padding: "16px 20px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 16,
    }}>
      <div>
        {hasCritical ? (
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11,
            fontWeight: 700,
            background: "#fbeaec",
            color: "#7a1f2e",
            border: "1px solid #dba8b0",
            padding: "4px 12px",
            borderRadius: 3,
          }}>
            ⚠ {criticalCount} critical provision{criticalCount > 1 ? "s" : ""} — review before signing
          </span>
        ) : totalActionable > 0 ? (
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11,
            fontWeight: 700,
            background: "#fdf0e4",
            color: "#8b4a0e",
            border: "1px solid #e8c490",
            padding: "4px 12px",
            borderRadius: 3,
          }}>
            ◆ {totalActionable} item{totalActionable > 1 ? "s" : ""} require negotiation
          </span>
        ) : (
          <span style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            fontSize: 11,
            fontWeight: 700,
            background: "#e6f0eb",
            color: "#1e4d35",
            border: "1px solid #a8d4b8",
            padding: "4px 12px",
            borderRadius: 3,
          }}>
            ✓ No critical blockers
          </span>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
        <button
          type="button"
          onClick={onOpenFindings}
          style={{
            background: "#18160f",
            color: "white",
            border: "none",
            borderRadius: 5,
            padding: "8px 16px",
            fontSize: 12,
            fontWeight: 500,
            fontFamily: "var(--font-dm-sans)",
            cursor: "pointer",
          }}
        >
          Open findings ({findings.length})
        </button>
        <span style={{ fontSize: 11, color: "#9c9484" }}>
          Composite score: {score.composite}/100
        </span>
      </div>
    </div>
  );
}
