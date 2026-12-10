"use client";

import React from "react";
import type { ContractModel, ContractFinding } from "@/app/lib/verify/lenses/contract/types";
import type { ContractScoreOutput } from "@/app/lib/verify/lenses/contract/scoring/scoreContractLens";
import ContractQuickFacts from "./ContractQuickFacts";
import ContractRiskSnapshot from "./ContractRiskSnapshot";
import PowerBalanceMeter from "./PowerBalanceMeter";
import styles from "@/app/styles/contracts.module.css";

function SubScoreRow({ label, value }: { label: string; value: number }) {
  const color = value >= 90 ? "#52a877" : value >= 75 ? "#c49a1a" : "#8b4a0e";
  return (
    <div style={{ flex: 1, paddingRight: 16, marginRight: 16, borderRight: "1px solid #e2ddd4" }}>
      <span style={{ display: "block", fontSize: 9, fontWeight: 700, letterSpacing: "0.9px", textTransform: "uppercase", color: "#9c9484", marginBottom: 5 }}>{label}</span>
      <span style={{ display: "block", fontFamily: "var(--font-cormorant)", fontSize: 22, fontWeight: 500, color: "#18160f", lineHeight: 1, marginBottom: 6 }}>{value}</span>
      <div style={{ height: 2, background: "#e2ddd4", borderRadius: 1, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${value}%`, background: color, borderRadius: 1 }} />
      </div>
    </div>
  );
}

export default function ContractSummaryStrip({
  model,
  findings,
  score,
  onSelectFinding,
}: {
  model: ContractModel;
  findings: ContractFinding[];
  score: ContractScoreOutput;
  runDurationMs: number;
  engineVersion: string;
  onSelectFinding: (finding: ContractFinding) => void;
}) {
  const kicker = score.criticalCount > 0
    ? `${score.criticalCount} critical provision${score.criticalCount > 1 ? "s" : ""} require${score.criticalCount === 1 ? "s" : ""} immediate attention`
    : score.highCount > 0
      ? `${score.highCount} provision${score.highCount > 1 ? "s" : ""} require your attention`
      : "Contract posture within acceptable bounds";

  const headline = score.criticalCount > 0
    ? `This agreement has actionable gaps — ${score.criticalCount === 1 ? "one carries" : "some carry"} material financial exposure for your client.`
    : "Contract posture requires focused clause review before final signature.";

  const narrative = `${findings.length} flagged clauses require counsel review, with ${score.criticalCount} critical and ${score.highCount} high-priority items shaping the immediate posture. The contract currently leans ${score.powerBalance.vendorLeverage > score.powerBalance.customerLeverage ? "vendor-favorable" : "customer-favorable"}, with leverage concentrated in the most consequential obligations and remedies. Use the findings workspace first, then move into structural maps and negotiation strategy once the primary risk clauses are understood.`;

  return (
    <div className={styles.summaryGrid}>
      <div className={styles.stack}>
        <div style={{ background: "#ffffff", border: "1px solid #e2ddd4", borderTop: "3px solid #18160f", borderRadius: "0 0 12px 12px", overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 40, alignItems: "start", padding: "26px 28px 22px" }}>
            <div>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "1.2px", textTransform: "uppercase", color: "#9c9484", marginBottom: 8 }}>COUNSEL'S BRIEF</div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "1.3px", textTransform: "uppercase", color: "#8b4a0e", marginBottom: 9 }}>{kicker}</div>
              <div style={{ fontFamily: "var(--font-cormorant)", fontSize: 24, fontWeight: 600, fontStyle: "normal", lineHeight: 1.36, color: "#18160f", letterSpacing: "-0.1px", marginBottom: 12, maxWidth: 620 }}>{headline}</div>
              <p style={{ margin: 0, fontSize: 13.5, color: "#5c5748", lineHeight: 1.78, maxWidth: 660, marginBottom: 20, fontWeight: 400 }}>{narrative}</p>
              <div style={{ display: "flex" }}>
                <SubScoreRow label="Structural" value={score.dimensions.structural} />
                <SubScoreRow label="Obligation" value={score.dimensions.obligation} />
                <SubScoreRow label="Temporal" value={score.dimensions.temporal} />
                <SubScoreRow label="Liability" value={score.dimensions.liability} />
                <div style={{ flex: 1 }}><SubScoreRow label="Economic" value={score.dimensions.economic} /></div>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontFamily: "var(--font-cormorant)", fontSize: 54, fontWeight: 400, lineHeight: 1, color: "#18160f", letterSpacing: "-1px", textAlign: "right" }}>{score.composite}</div>
            </div>
          </div>
          <div style={{ background: "#f7f2e6", borderTop: "1px solid #e0d4b0", padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.8px", textTransform: "uppercase", color: "#9a7c3a", marginBottom: 4 }}>POWER BALANCE</div>
              <div style={{ fontSize: 13, color: "#5c5748" }}>Vendor leverage {score.powerBalance.vendorLeverage}% vs customer leverage {score.powerBalance.customerLeverage}%.</div>
            </div>
            <div style={{ minWidth: 220 }}>
              <PowerBalanceMeter vendorLeverage={score.powerBalance.vendorLeverage} customerLeverage={score.powerBalance.customerLeverage} />
            </div>
          </div>
        </div>
        <ContractQuickFacts model={model} />
      </div>
      <ContractRiskSnapshot findings={findings} onSelect={onSelectFinding} />
    </div>
  );
}
