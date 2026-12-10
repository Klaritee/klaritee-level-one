"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import type { ContractScoreOutput } from "@/app/lib/verify/lenses/contract/scoring/scoreContractLens";
import Badge from "@/app/components/ui/Badge";

export default function ContractScoreBar({ score, runDurationMs, engineVersion }: { score: ContractScoreOutput; runDurationMs: number; engineVersion: string }) {
  const { colors } = useTheme();
  const compositeTone = score.composite >= 75 ? colors.pass.text : score.composite >= 50 ? colors.high.text : colors.critical.text;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 16, alignItems: "center" }}>
      <div>
        <div style={{ fontSize: 12, color: colors.textDim, marginBottom: 8 }}>Contract integrity score</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
          <span style={{ fontSize: 42, fontWeight: 700, color: compositeTone, lineHeight: 1 }}>{score.composite}</span>
          <span style={{ fontSize: 14, color: colors.textMuted }}>/100</span>
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {score.criticalCount > 0 ? <Badge tone="critical">{score.criticalCount} critical</Badge> : null}
        {score.highCount > 0 ? <Badge tone="high">{score.highCount} high</Badge> : null}
        {score.superDetectorsFired.length > 0 ? <Badge tone="critical">Litigation risk detected</Badge> : null}
        {score.composite < 50 ? <Badge tone="critical">Review before signature</Badge> : null}
      </div>
      <div style={{ fontSize: 12, color: colors.textMuted }}>
        <div>{runDurationMs}ms</div>
        <div>v{engineVersion}</div>
      </div>
    </div>
  );
}
