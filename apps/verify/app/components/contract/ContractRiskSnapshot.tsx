"use client";

import React from "react";
import type { ContractFinding } from "@/app/lib/verify/lenses/contract/types";
import { CONTRACT_DETECTOR_MAP } from "@/app/lib/verify/lenses/contract/detectors/registry";
import SurfaceCard from "@/app/components/ui/SurfaceCard";
import Badge from "@/app/components/ui/Badge";
import { useTheme } from "@/app/providers/ThemeProvider";

export default function ContractRiskSnapshot({ findings, onSelect }: { findings: ContractFinding[]; onSelect: (finding: ContractFinding) => void }) {
  const { colors } = useTheme();
  const topFindings = findings.slice(0, 5);

  return (
    <SurfaceCard padding="normal">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Immediate review priorities</div>
          <div style={{ fontSize: 12, color: colors.textMuted }}>The highest-severity findings shown first.</div>
        </div>
        <Badge tone="accent">{findings.length} findings</Badge>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {topFindings.map((finding, index) => {
          const detector = CONTRACT_DETECTOR_MAP.get(finding.code);
          const tone = finding.severity === "CRITICAL" ? "critical" : finding.severity === "HIGH" ? "high" : finding.severity === "MED" ? "medium" : "low";
          return (
            <button
              key={`${finding.code}-${index}`}
              type="button"
              onClick={() => onSelect(finding)}
              style={{
                textAlign: "left",
                border: `1px solid ${colors.borderLight}`,
                borderRadius: 14,
                background: colors.altCardBg,
                padding: 14,
                color: colors.text,
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
                <div style={{ fontWeight: 600 }}>{detector?.title ?? finding.code}</div>
                <Badge tone={tone}>{finding.severity}</Badge>
              </div>
              <div style={{ fontSize: 13, color: colors.textMuted, lineHeight: 1.5 }}>{finding.why}</div>
            </button>
          );
        })}
      </div>
    </SurfaceCard>
  );
}
