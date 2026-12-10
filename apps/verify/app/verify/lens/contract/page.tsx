"use client";

import React, { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { handleFileUpload as processFileUpload } from "@/app/lib/fileUploadUtils";
import LensSwitcher, { type LensId } from "@/app/components/LensSwitcher";
import type {
  ContractModel, ContractFinding, ContractType, IntentMatchResult, IntentStatement,
} from "@/app/lib/verify/lenses/contract/types";
import { CONTRACT_TYPE_REGISTRY } from "@/app/lib/verify/lenses/contract/config/contractTypeRegistry";
import type { ContractScoreOutput } from "@/app/lib/verify/lenses/contract/scoring/scoreContractLens";
import type { ContractReceipt } from "@/app/lib/verify/lenses/contract/generateContractReceipt";
import type { NegotiationPlan } from "@/app/lib/verify/lenses/contract/negotiation/generateNegotiationPlan";
import type { ChangeSafetyReport } from "@/app/lib/verify/lenses/contract/changeSafety/analyzeChangeSafety";
import ContractLensLayout from "@/app/components/contract/ContractLensLayout";

type ApiResponse = {
  run_id: string;
  model: ContractModel;
  findings: ContractFinding[];
  score: ContractScoreOutput;
  intentResults?: IntentMatchResult[];
  negotiationPlan?: NegotiationPlan;
  receipt?: ContractReceipt;
  runDurationMs: number;
  engineVersion: string;
  contractType?: ContractType;
};

type SidebarProps = {
  contractType: ContractType;
  onContractTypeChange: (type: ContractType) => void;
  onRunAnalysis: () => void;
  loading: boolean;
  hasText: boolean;
};

function Sidebar({ contractType, onContractTypeChange, onRunAnalysis, loading, hasText }: SidebarProps) {
  return (
    <aside style={{
      width: 268,
      minWidth: 268,
      background: "#ffffff",
      borderRight: "1px solid #e2ddd4",
      height: "100vh",
      position: "fixed",
      top: 0,
      left: 0,
      display: "flex",
      flexDirection: "column",
      zIndex: 10,
      overflowY: "auto",
    }}>
      <div style={{ padding: "26px 22px 18px", borderBottom: "1px solid #e2ddd4" }}>
        <div style={{
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: 20,
          fontWeight: 600,
          color: "#18160f",
          letterSpacing: "-0.3px",
        }}>
          <span style={{ color: "#1e4d35" }}>Klaritee</span> Contracts{" "}
          <span style={{
            display: "inline-block",
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: "0.8px",
            textTransform: "uppercase" as const,
            color: "#9a7c3a",
            background: "#f7f2e6",
            border: "1px solid #e0d4b0",
            padding: "2px 7px",
            borderRadius: 3,
            verticalAlign: "middle",
            fontFamily: '"DM Sans", sans-serif',
          }}>Beta</span>
        </div>
        <div style={{ fontSize: 11, color: "#9c9484", marginTop: 4 }}>
          Contract intelligence. Counsel confidence.
        </div>
      </div>

      <div style={{ padding: "18px 22px 6px", fontSize: 9, fontWeight: 700, letterSpacing: "1.2px", textTransform: "uppercase" as const, color: "#9c9484" }}>
        Navigation
      </div>
      {[
        { label: "All Contracts", active: true },
        { label: "Recent", active: false },
        { label: "Matter Tracker", active: false },
      ].map((item) => (
        <div key={item.label} style={{
          display: "flex",
          alignItems: "center",
          gap: 9,
          padding: "9px 14px",
          margin: "1px 8px",
          borderRadius: 6,
          cursor: "pointer",
          fontSize: 13,
          background: item.active ? "#1e4d35" : "transparent",
          color: item.active ? "white" : "#5c5748",
        }}>
          {item.label}
        </div>
      ))}

      <div style={{ marginTop: "auto", padding: 16, borderTop: "1px solid #e2ddd4", display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <label style={{ display: "block", fontSize: 9, fontWeight: 700, letterSpacing: "1.2px", textTransform: "uppercase" as const, color: "#9c9484", marginBottom: 6 }}>
            Contract Profile
          </label>
          <select
            value={contractType}
            onChange={(e) => onContractTypeChange(e.target.value as ContractType)}
            style={{
              width: "100%",
              background: "#ffffff",
              border: "1px solid #e2ddd4",
              borderRadius: 6,
              color: "#18160f",
              padding: "9px 12px",
              fontSize: 12,
              fontFamily: '"DM Sans", sans-serif',
            }}
          >
            {Object.entries(CONTRACT_TYPE_REGISTRY).map(([value, config]) => (
              <option key={value} value={value}>{config.displayName}</option>
            ))}
          </select>
        </div>
        <button
          onClick={onRunAnalysis}
          disabled={!hasText || loading}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
            padding: 10,
            background: hasText && !loading ? "#18160f" : "#c8c0b0",
            color: "white",
            border: "none",
            borderRadius: 6,
            fontFamily: '"DM Sans", sans-serif',
            fontSize: 13,
            fontWeight: 500,
            cursor: hasText && !loading ? "pointer" : "not-allowed",
          }}
        >
          {loading ? "Analyzing..." : "Run Analysis"}
        </button>
      </div>
    </aside>
  );
}

export default function ContractLensPage() {
  const router = useRouter();
  const [contractText, setContractText] = useState("");
  const [intentText] = useState("");
  const [result, setResult] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changeSafetyReport, setChangeSafetyReport] = useState<ChangeSafetyReport | null>(null);
  const [contractType, setContractType] = useState<ContractType>("general");
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const briefRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && briefRef.current) {
      briefRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [result]);

  const handleFileUpload = useCallback((file: File) => {
    processFileUpload(file, {
      setText: setContractText,
      setUploading: setUploadingFile,
      setFilename: setUploadedFilename,
      setError: setError,
      resetAnalysis: () => { setResult(null); setChangeSafetyReport(null); },
    });
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  }, [handleFileUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);


  const handleLensChange = useCallback((lens: LensId) => {
    if (lens !== "contract") router.push("/");
  }, [router]);

  const handleRun = useCallback(async () => {
    if (!contractText.trim()) return;
    setLoading(true);
    setError(null);
    setChangeSafetyReport(null);
    const stmts: IntentStatement[] = intentText.split("\n").map((l) => l.trim()).filter(Boolean)
      .map((text) => ({ text, category: "outcome" as const }));
    try {
      const res = await fetch("/api/evaluate/contract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentText: contractText,
          lens: "contract",
          intentStatements: stmts.length > 0 ? stmts : undefined,
          includeNegotiationPlan: true,
          contractType,
        }),
      });
      if (!res.ok) throw new Error((await res.json()).error || `HTTP ${res.status}`);
      setResult(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [contractText, intentText, contractType]);

  const handleChangeSafety = useCallback(async (idx: number) => {
    if (!contractText.trim()) return;
    try {
      const res = await fetch("/api/contract/change-safety", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentText: contractText, changedSectionIndex: idx }),
      });
      if (res.ok) setChangeSafetyReport((await res.json()).report);
    } catch { /* non-critical */ }
  }, [contractText]);

  const resetRun = useCallback(() => {
    setContractText("");
    setResult(null);
    setError(null);
    setChangeSafetyReport(null);
    setUploadedFilename(null);
  }, []);

  const matterTitle = uploadedFilename
    ? uploadedFilename.replace(/\.[^/.]+$/, "")
    : result
    ? CONTRACT_TYPE_REGISTRY[result.contractType ?? contractType]?.displayName ?? "Contract Review"
    : "New Contract";

  const matterSubtitle = CONTRACT_TYPE_REGISTRY[contractType]?.displayName ?? "General";

  return (
    <div style={{ minHeight: "100vh", background: "#f5f3ee", display: "flex" }}>

      <Sidebar
        contractType={contractType}
        onContractTypeChange={setContractType}
        onRunAnalysis={handleRun}
        loading={loading}
        hasText={!!contractText.trim()}
      />

      <div style={{ marginLeft: 268, flex: 1, display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* Topbar */}
        <div style={{
          position: "sticky",
          top: 0,
          zIndex: 5,
          background: "#ffffff",
          borderBottom: "1px solid #e2ddd4",
          height: 58,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 36px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#18160f" }}>{matterTitle}</span>
            <span style={{
              fontSize: 11,
              color: "#9c9484",
              background: "#efece5",
              padding: "3px 10px",
              borderRadius: 3,
            }}>{matterSubtitle}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button onClick={resetRun} style={{
              display: "flex", alignItems: "center", gap: 5,
              padding: "7px 13px", border: "1px solid #e2ddd4",
              background: "#ffffff", borderRadius: 5,
              fontSize: 12, color: "#5c5748", cursor: "pointer",
            }}>+ New Run</button>
            <button style={{
              display: "flex", alignItems: "center", gap: 5,
              padding: "7px 13px", border: "1px solid #e2ddd4",
              background: "#ffffff", borderRadius: 5,
              fontSize: 12, color: "#5c5748", cursor: "pointer",
            }}>↓ Export</button>
            <button onClick={handleRun} disabled={!contractText.trim() || loading} style={{
              display: "flex", alignItems: "center", gap: 5,
              padding: "7px 13px",
              background: "#18160f", color: "white",
              border: "1px solid #18160f", borderRadius: 5,
              fontSize: 12, fontWeight: 500, cursor: "pointer",
            }}>↺ Re-evaluate</button>
          </div>
        </div>

        <div style={{ flex: 1, padding: "32px 36px", maxWidth: 1080, width: "100%" }}>

          {!result && (
            <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.doc,.txt,.md"
                style={{ display: "none" }}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); e.target.value = ""; }}
              />

              {uploadingFile ? (
                <div style={{ fontSize: 13, color: "#9c9484", padding: "40px 0", textAlign: "center" }}>
                  Extracting text from {uploadingFile}...
                </div>
              ) : (
                <>
                  {/* Large input box */}
                  <div
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    style={{
                      position: "relative",
                      width: "100%",
                      background: "#ffffff",
                      border: "1px solid #e2ddd4",
                      borderRadius: 10,
                      overflow: "hidden",
                    }}
                  >
                    <textarea
                      value={contractText}
                      onChange={(e) => setContractText(e.target.value)}
                      placeholder="Upload Doc, PDF, Paste Text, or Drag and Drop"
                      style={{
                        width: "100%",
                        height: "calc(100vh - 220px)",
                        minHeight: 500,
                        background: "transparent",
                        border: "none",
                        color: "#18160f",
                        padding: "20px 22px",
                        fontSize: 13,
                        fontFamily: '"Cormorant Garamond", Georgia, serif',
                        lineHeight: 1.8,
                        resize: "none",
                        outline: "none",
                        boxSizing: "border-box",
                        display: "block",
                      }}
                    />

                    {/* Upload file button — centered, only shown when box is empty */}
                    {!contractText && (
                      <div style={{
                        position: "absolute",
                        top: "50%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        pointerEvents: "none",
                      }}>
                        <button
                          type="button"
                          onMouseDown={(e) => { e.preventDefault(); fileInputRef.current?.click(); }}
                          style={{
                            pointerEvents: "all",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 7,
                            padding: "9px 16px",
                            background: "#ffffff",
                            border: "1px solid #e2ddd4",
                            borderRadius: 7,
                            fontSize: 13,
                            fontWeight: 500,
                            color: "#5c5748",
                            cursor: "pointer",
                            fontFamily: '"DM Sans", sans-serif',
                            boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                          }}
                        >
                          {/* Paperclip icon */}
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                            <path d="M12.5 6.5L6.5 12.5C5.1 13.9 2.9 13.9 1.5 12.5C0.1 11.1 0.1 8.9 1.5 7.5L7.5 1.5C8.4 0.6 9.8 0.6 10.7 1.5C11.6 2.4 11.6 3.8 10.7 4.7L5.2 10.2C4.8 10.6 4.1 10.6 3.7 10.2C3.3 9.8 3.3 9.1 3.7 8.7L8.7 3.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          Upload file
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Footer: upload link left, char count right */}
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 8,
                    padding: "0 2px",
                  }}>
                    {contractText ? (
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          background: "transparent",
                          border: "none",
                          fontSize: 12,
                          color: "#9c9484",
                          cursor: "pointer",
                          fontFamily: '"DM Sans", sans-serif',
                          padding: 0,
                        }}
                      >
                        {/* Paperclip icon */}
                        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                          <path d="M12.5 6.5L6.5 12.5C5.1 13.9 2.9 13.9 1.5 12.5C0.1 11.1 0.1 8.9 1.5 7.5L7.5 1.5C8.4 0.6 9.8 0.6 10.7 1.5C11.6 2.4 11.6 3.8 10.7 4.7L5.2 10.2C4.8 10.6 4.1 10.6 3.7 10.2C3.3 9.8 3.3 9.1 3.7 8.7L8.7 3.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        Upload file
                      </button>
                    ) : (
                      <span />
                    )}
                    <span style={{ fontSize: 11, color: "#c8c0b0", fontFamily: '"DM Sans", sans-serif' }}>
                      {contractText.length.toLocaleString()} chars
                    </span>
                  </div>
                </>
              )}

              {error && (
                <div style={{
                  marginTop: 12, padding: "8px 16px",
                  background: "#fbeaec", border: "1px solid #dba8b0",
                  borderRadius: 6, fontSize: 13, color: "#7a1f2e",
                }}>{error}</div>
              )}
            </div>
          )}

          {result && (
            <div ref={briefRef}>
              <ContractLensLayout
                documentText={contractText}
                model={result.model}
                findings={result.findings}
                score={result.score}
                intentResults={result.intentResults}
                negotiationPlan={result.negotiationPlan}
                receipt={result.receipt}
                runDurationMs={result.runDurationMs}
                engineVersion={result.engineVersion}
                changeSafetyReport={changeSafetyReport}
                onChangeSafetySelect={handleChangeSafety}
              />
            </div>
          )}

        </div>
      </div>
    </div>
  );
}