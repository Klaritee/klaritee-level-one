"use client";

import React, { useCallback, useState } from "react";
import type {
  ContractFinding,
  ContractModel,
  IntentMatchResult,
} from "@/app/lib/verify/lenses/contract/types";
import type { ContractScoreOutput } from "@/app/lib/verify/lenses/contract/scoring/scoreContractLens";
import type { ContractReceipt } from "@/app/lib/verify/lenses/contract/generateContractReceipt";
import type { NegotiationPlan } from "@/app/lib/verify/lenses/contract/negotiation/generateNegotiationPlan";
import type { ChangeSafetyReport } from "@/app/lib/verify/lenses/contract/changeSafety/analyzeChangeSafety";
import SurfaceCard from "@/app/components/ui/SurfaceCard";
import EmptyState from "@/app/components/ui/EmptyState";
import ContractWorkspace from "./ContractWorkspace";
import FindingsList from "./FindingsList";
import NegotiationPanel from "./NegotiationPanel";
import ChangeSafetyPanel from "./ChangeSafetyPanel";
import IntentMatcher from "./IntentMatcher";
import IntegrityPentagon from "./IntegrityPentagon";
import ObligationMap from "./maps/ObligationMap";
import TimelineMap from "./maps/TimelineMap";
import RiskHeatmap from "./maps/RiskHeatmap";
import ClauseDependencyMap from "./maps/ClauseDependencyMap";
import PowerBalanceMeter from "./PowerBalanceMeter";
import PowerTopology from "./maps/PowerTopology";
import { resolveSectionIndexForFinding, resolveSectionIndexForStart } from "./workspaceUtils";
import styles from "@/app/styles/contracts.module.css";
import { contractColors } from "@/lib/ui/theme";

type Props = {
  documentText: string;
  model: ContractModel;
  findings: ContractFinding[];
  score: ContractScoreOutput;
  intentResults?: IntentMatchResult[];
  negotiationPlan?: NegotiationPlan;
  receipt?: ContractReceipt;
  runDurationMs: number;
  engineVersion: string;
  changeSafetyReport: ChangeSafetyReport | null;
  onChangeSafetySelect: (index: number) => void;
};

type Tab = "document" | "findings" | "negotiation" | "maps" | "intent" | "receipt";

const TABS: { id: Tab; label: string }[] = [
  { id: "document", label: "Document" },
  { id: "findings", label: "Findings" },
  { id: "negotiation", label: "Negotiation" },
  { id: "maps", label: "Maps" },
  { id: "intent", label: "Intent" },
  { id: "receipt", label: "Receipt" },
];

function AnalysisCard({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <SurfaceCard padding="normal" style={{ background: "#ffffff", border: `1px solid ${contractColors.border}`, borderRadius: 12, padding: "22px 24px" }}>
      <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 17, fontWeight: 600, color: contractColors.textPrimary, marginBottom: 4 }}>{title}</div>
      <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 11, color: contractColors.textMuted, marginBottom: 20 }}>{description}</div>
      {children}
    </SurfaceCard>
  );
}

function ReceiptRow({ label, value, mono = false }: { label: string; value: string | number; mono?: boolean }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "11px 16px",
      background: "#f5f3ee",
      borderRadius: 6,
      gap: 20,
    }}>
      <span style={{
        fontSize: 12,
        fontWeight: 500,
        color: "#5c5748",
        fontFamily: '"DM Sans", sans-serif',
      }}>
        {label}
      </span>
      <span style={{
        fontSize: 12,
        color: "#18160f",
        fontFamily: mono ? '"DM Mono", "Fira Mono", monospace' : '"DM Sans", sans-serif',
        fontWeight: mono ? 400 : 500,
        textAlign: "right",
        wordBreak: "break-all",
      }}>
        {value}
      </span>
    </div>
  );
}

export default function ContractLensLayout({
  documentText,
  model,
  findings,
  score,
  intentResults,
  negotiationPlan,
  receipt,
  runDurationMs,
  engineVersion,
  changeSafetyReport,
  onChangeSafetySelect,
}: Props) {
  const [activeFinding, setActiveFinding] = useState<ContractFinding | null>(null);
  const [activeSection, setActiveSection] = useState<number | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<Tab>("document");

  const handleFindingSelect = useCallback((finding: ContractFinding) => {
    setActiveFinding(finding);
    setActiveSection(resolveSectionIndexForFinding(model.sections, finding));
  }, [model.sections]);

  const handleJumpToSpan = useCallback((start: number) => {
    setActiveSection(resolveSectionIndexForStart(model.sections, start));
  }, [model.sections]);

  const criticalCount = score.criticalCount ?? 0;
  const highCount = score.highCount ?? 0;
  const totalActionable = criticalCount + highCount;

  const kicker = criticalCount > 0
    ? `${criticalCount} critical provision${criticalCount > 1 ? "s" : ""} require${criticalCount === 1 ? "s" : ""} immediate attention`
    : totalActionable > 0
    ? `${totalActionable} provision${totalActionable > 1 ? "s" : ""} require your attention`
    : "Contract posture within acceptable bounds";

  const headline = criticalCount > 0
    ? `This agreement has actionable gaps — ${criticalCount === 1 ? "one carries" : "some carry"} material financial exposure for your client.`
    : totalActionable > 0
    ? `This agreement requires focused clause review before final signature.`
    : `Contract posture is within acceptable bounds for this agreement type.`;

  const vendorFavored = score.powerBalance.vendorLeverage > score.powerBalance.customerLeverage;
  const balanced = Math.abs(score.powerBalance.vendorLeverage - score.powerBalance.customerLeverage) <= 10;

  const narrativeParagraphs = [
    findings.length > 0
      ? `The contract as drafted ${vendorFavored ? "favors the vendor" : balanced ? "is currently balanced between parties" : "favors the customer"} on ${totalActionable > 0 ? `${totalActionable} material point${totalActionable > 1 ? "s" : ""}` : "key provisions"}${criticalCount > 0 ? ", with liability exposure requiring immediate attention" : ""}.`
      : "No significant clause issues were detected in this contract.",
    totalActionable > 0
      ? `Leverage here is ${balanced ? "moderate" : vendorFavored ? "vendor-weighted" : "customer-weighted"}. ${totalActionable > 1 ? "These are" : "This is a"} standard negotiation point${totalActionable > 1 ? "s" : ""} that can be addressed with precise language before execution.`
      : "The document's structure and obligations are within normal parameters.",
    findings.length > 0
      ? `Begin with the Findings tab to review each flagged clause, then move to Negotiation for specific language recommendations.`
      : "Review the Document tab to verify clause language and confirm the contract meets your requirements.",
  ];

  return (
    <div>
      {/* Counsel's Brief */}
      <div style={{
        background: "#ffffff",
        border: "1px solid #e2ddd4",
        borderTop: "3px solid #18160f",
        borderRadius: "0 0 12px 12px",
        overflow: "hidden",
        marginBottom: 24,
      }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "1fr auto",
          gap: 40,
          alignItems: "start",
          padding: "26px 28px 22px",
        }}>
          <div>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "1.2px", textTransform: "uppercase" as const, color: "#9c9484", marginBottom: 8 }}>
              Counsel&apos;s Brief
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "1.3px", textTransform: "uppercase" as const, color: "#8b4a0e", marginBottom: 12 }}>
              {kicker}
            </div>
            <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 24, fontWeight: 600, lineHeight: 1.36, color: "#18160f", letterSpacing: "-0.1px", marginBottom: 16, maxWidth: 620 }}>
              {headline}
            </div>
            <div style={{ display: "grid", gap: 10, maxWidth: 660, marginBottom: 4 }}>
              {narrativeParagraphs.map((para, i) => (
                <p key={i} style={{ margin: 0, fontSize: 13.5, lineHeight: 1.78, color: "#5c5748", fontWeight: 400, fontFamily: '"DM Sans", sans-serif' }}>
                  {para}
                </p>
              ))}
            </div>
          </div>
          <div style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 54, fontWeight: 400, lineHeight: 1, color: "#18160f", letterSpacing: "-1px", textAlign: "right", flexShrink: 0 }}>
            {score.composite}
          </div>
        </div>

        <div style={{ background: "#f7f2e6", borderTop: "1px solid #e0d4b0", padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.8px", textTransform: "uppercase" as const, color: "#9a7c3a", marginBottom: 3 }}>
              Power Balance
            </div>
            <div style={{ fontSize: 13, color: "#5c5748" }}>
              {balanced
                ? "Currently balanced — resolving open items shifts leverage to your client"
                : vendorFavored
                ? "Vendor-favorable — targeted clause revisions recommended before signing"
                : "Customer-favorable — standard execution posture"}
            </div>
          </div>
          <PowerBalanceMeter
            vendorLeverage={score.powerBalance.vendorLeverage}
            customerLeverage={score.powerBalance.customerLeverage}
          />
        </div>
      </div>

      {/* Tab row */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #e2ddd4", marginBottom: 24 }}>
        {TABS.map((tab) => {
          const count = tab.id === "findings" ? findings.length
            : tab.id === "negotiation" ? (negotiationPlan?.priority?.length ?? 0) + (negotiationPlan?.recommended?.length ?? 0)
            : null;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "10px 18px", fontSize: 13,
                fontWeight: activeTab === tab.id ? 600 : 400,
                color: activeTab === tab.id ? "#18160f" : "#9c9484",
                background: "transparent", border: "none",
                borderBottom: activeTab === tab.id ? "2px solid #18160f" : "2px solid transparent",
                marginBottom: -1, cursor: "pointer",
                fontFamily: '"DM Sans", sans-serif',
                display: "flex", alignItems: "center", gap: 6,
              }}
            >
              {tab.label}
              {count !== null && count > 0 && (
                <span style={{
                  fontSize: 10, fontWeight: 700,
                  background: activeTab === tab.id ? "#18160f" : "#efece5",
                  color: activeTab === tab.id ? "white" : "#5c5748",
                  padding: "1px 6px", borderRadius: 3,
                }}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab content */}
      {activeTab === "document" && (
        <ContractWorkspace
          documentText={documentText}
          findings={findings}
          sections={model.sections}
          activeSection={activeSection}
          activeFinding={activeFinding}
          onFindingSelect={handleFindingSelect}
          onFindingClose={() => setActiveFinding(null)}
          onJumpToSpan={handleJumpToSpan}
          onSectionSelect={setActiveSection}
        />
      )}

      {activeTab === "findings" && (
        <FindingsList
          findings={findings}
          score={score}
          onFindingClick={handleFindingSelect}
          documentText={documentText}
          sections={model.sections}
        />
      )}

      {activeTab === "negotiation" && (
        <div>
          {negotiationPlan
            ? <NegotiationPanel plan={negotiationPlan} />
            : <EmptyState title="No negotiation plan" description="Run analysis to generate negotiation asks." />}
        </div>
      )}

      {activeTab === "maps" && (
        <div className={styles.analysisGrid}>
          <AnalysisCard title="Obligation Map" description="Compare extracted obligations by party and surface asymmetry.">
            <ObligationMap obligations={model.obligations} parties={model.parties} findings={findings} />
          </AnalysisCard>
          <AnalysisCard title="Obligation Timeline" description="Review extracted dates, deadlines, and renewal sequencing.">
            <TimelineMap events={model.timelineEvents} findings={findings} />
          </AnalysisCard>
          <AnalysisCard title="Risk Concentration" description="See which sections carry the highest finding density and severity.">
            <RiskHeatmap findings={findings} sections={model.sections} onSectionClick={setActiveSection} />
          </AnalysisCard>
          <AnalysisCard title="Contract Integrity" description="Five score dimensions visualized across structural, obligation, temporal, liability, and economic health.">
            <IntegrityPentagon dimensions={score.dimensions} size={260} />
          </AnalysisCard>
          <AnalysisCard title="Power Topology" description="Clause-by-clause leverage distribution — see which provisions pull toward vendor or customer.">
            <PowerTopology
              findings={findings}
              vendorLeverage={score.powerBalance.vendorLeverage}
              customerLeverage={score.powerBalance.customerLeverage}
            />
          </AnalysisCard>
          <AnalysisCard title="Clause Dependency Graph" description="Inspect cross-reference density and broken dependency links.">
            <ClauseDependencyMap crossReferences={model.crossReferences} findings={findings} />
          </AnalysisCard>
        </div>
      )}

      {activeTab === "intent" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {intentResults && intentResults.length > 0
            ? <IntentMatcher results={intentResults} />
            : <EmptyState title="No intent statements" description="Add desired outcomes and rerun to compare them against the contract." />}
          <AnalysisCard title="Change Safety" description="Estimate downstream impact before editing a specific section.">
            <ChangeSafetyPanel report={changeSafetyReport} sections={model.sections} onSectionSelect={onChangeSafetySelect} />
          </AnalysisCard>
        </div>
      )}

      {activeTab === "receipt" && (
        <div style={{ maxWidth: 740 }}>
          {receipt ? (
            <div style={{
              background: "#ffffff",
              border: "1px solid #e2ddd4",
              borderRadius: 12,
              overflow: "hidden",
              padding: "24px 28px",
            }}>
              {/* Header */}
              <div style={{
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "1.2px",
                textTransform: "uppercase" as const,
                color: "#9c9484",
                marginBottom: 20,
                fontFamily: '"DM Sans", sans-serif',
              }}>
                Audit Receipt
              </div>

              {/* Rows */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <ReceiptRow label="run_id" value={receipt.run_id} mono />
                <ReceiptRow label="engine_version" value={receipt.engine_version} mono />
                <ReceiptRow label="timestamp_utc" value={new Date(receipt.timestamp_utc).toLocaleString()} mono />
                <ReceiptRow label="input_hash" value={receipt.input_hash} mono />
                <ReceiptRow label="lens" value={receipt.lens} mono />
                <ReceiptRow label="verdict" value={receipt.findings_count === 0 ? "PASS" : criticalCount > 0 ? "CRITICAL" : highCount > 0 ? "WARN" : "PASS"} mono />
                <ReceiptRow label="source" value="User" />
                <ReceiptRow label="document_type" value="General / Other" />
                <ReceiptRow label="input_chars" value={documentText.length.toLocaleString()} />
                <ReceiptRow label="total_flags" value={receipt.findings_count} />
                <ReceiptRow label="critical_count" value={receipt.critical_count} />
                <ReceiptRow label="high_count" value={receipt.high_count} />
                <ReceiptRow label="composite_score" value={receipt.composite_score} />
                <ReceiptRow label="structural" value={receipt.dimensions.structural} />
                <ReceiptRow label="obligation" value={receipt.dimensions.obligation} />
                <ReceiptRow label="temporal" value={receipt.dimensions.temporal} />
                <ReceiptRow label="liability" value={receipt.dimensions.liability} />
                <ReceiptRow label="economic" value={receipt.dimensions.economic} />
                <ReceiptRow label="vendor_leverage" value={`${receipt.contractSummary.powerBalance.vendorLeverage}%`} />
                <ReceiptRow label="customer_leverage" value={`${receipt.contractSummary.powerBalance.customerLeverage}%`} />
                <ReceiptRow label="obligation_count" value={receipt.contractSummary.obligationCount} />
                <ReceiptRow label="party_count" value={receipt.contractSummary.partyCount} />
                <ReceiptRow label="intent_conflicts" value={receipt.contractSummary.intentConflictCount} />
                {receipt.contractSummary.superDetectorsFired.length > 0 && (
                  <ReceiptRow
                    label="super_detectors"
                    value={receipt.contractSummary.superDetectorsFired.join(", ")}
                    mono
                  />
                )}
                <ReceiptRow label="receipt_hash" value={receipt.receiptHash} mono />
              </div>
            </div>
          ) : (
            <EmptyState title="No receipt" description="Run analysis to generate an audit receipt." />
          )}
        </div>
      )}
    </div>
  );
}