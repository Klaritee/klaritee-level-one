"use client";

import React, { useMemo, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

// ── New layout components ──────────────────────────────────────────────────────
import VerifySidebar from "./components/VerifySidebar";
import VerifyTopbar from "./components/VerifyTopbar";
import VerifyTabBar, { type VerifyTabKey } from "./components/VerifyTabBar";
import DocumentInputView from "./components/DocumentInputView";

// ── Existing tab components (untouched) ───────────────────────────────────────
import OverviewTab from "./components/tabs/OverviewTab";
import FindingsTab from "./components/tabs/FindingsTab";
import RepairTab from "./components/tabs/RepairTab";
import EvidenceTab from "./components/tabs/EvidenceTab";
import ChecklistTab from "./components/tabs/ChecklistTab";
import ReviewTab from "./components/tabs/ReviewTab";

// ── Existing page-level components (untouched) ────────────────────────────────
import CompareMode from "./components/CompareMode";
import DocumentReviewView from "./components/DocumentReviewView";
import {
  DocumentTypeIndicator,
  HeadlineRiskPanel,
} from "./components/CalibratedResultPanels";

// ── Types ──────────────────────────────────────────────────────────────────────
import type { ExecEvaluation } from "@/lib/engine/types";
import type { CalibratedBoundaryResult } from "@/engine/boundary/types";
import type { ExecutiveConsumerViewModel } from "./lib/consumer/executiveViewModel";

// ── Theme ──────────────────────────────────────────────────────────────────────
import { useTheme } from "./providers/ThemeProvider";

// ── LEGACY COLOR BRIDGE ───────────────────────────────────────────────────────
import { setColors } from "./components/ResultCards";
import { setColors as setCompareColors } from "./components/CompareMode";
import { setColors as setEvidenceColors } from "./components/tabs/EvidenceTab";
import { setColors as setChecklistColors } from "./components/tabs/ChecklistTab";
import { setColors as setReviewColors } from "./components/tabs/ReviewTab";
import { setColors as setEvalColors, VerdictHeader } from "./components/EvalComponents";
import { setColors as setCalibratedColors } from "./components/CalibratedResultPanels";
// ── END LEGACY COLOR BRIDGE ───────────────────────────────────────────────────

// ── Shared utilities ───────────────────────────────────────────────────────────
import {
  colors,
  severityColors,
  setStateColors,
  type DocumentTypeValue,
  extractDates,
  getResponsiveStyles,
  buildEnrichedSpans,
  highlightPhrasesRich,
  PLAIN_ENGLISH,
} from "./lib/evaluationState";
import {
  exportToPDF as exportToPDFUtil,
  exportCertificate as exportCertificateUtil,
  exportToWord as exportToWordUtil,
} from "./lib/exportUtils";
import {
  useRepairMode,
  severityOrder,
  getEvidenceSentence,
  formatReasonCodeName,
} from "./hooks/useRepairMode";
import {
  handleFileUpload as doFileUpload,
  handleDrop as doDrop,
  handleDragOver,
} from "./lib/fileUploadUtils";
import { useFindingNavigation } from "./hooks/useFindingNavigation";
import { useEvaluation } from "./hooks/useEvaluation";

// ── Constants ─────────────────────────────────────────────────────────────────
const SIDEBAR_W = 260;
const LIGHT_BG = "#f7f5f0";

export default function Page() {
  const router = useRouter();

  // ── Theme ─────────────────────────────────────────────────────────────────
  const { theme, isDark, colors: activeColors } = useTheme();
  const uiTheme: "dark" | "light" = theme === "dark" ? "dark" : "light";

  // ── LEGACY COLOR BRIDGE ────────────────────────────────────────────────────
  setStateColors(activeColors, isDark);
  setColors(activeColors);
  setEvalColors(activeColors);
  setCompareColors(activeColors);
  setEvidenceColors(activeColors);
  setChecklistColors(activeColors);
  setReviewColors(activeColors);
  setCalibratedColors(activeColors);
  // ── END LEGACY COLOR BRIDGE ────────────────────────────────────────────────

  const responsiveStyles = getResponsiveStyles(activeColors);

  // ── Mode ──────────────────────────────────────────────────────────────────
  const [mode, setMode] = useState<"single" | "compare">("single");

  // ── Lens ──────────────────────────────────────────────────────────────────
  const [lens, setLens] = useState<"EXEC" | "COMPLIANCE" | "CONTRACT">("EXEC");

  const handleLensChange = useCallback((lensId: string) => {
    if (lensId === "contract") {
      router.push("/verify/lens/contract");
    } else if (lensId === "executive") {
      setLens("EXEC");
    } else if (lensId === "compliance") {
      setLens("COMPLIANCE");
    }
  }, [router]);

  const lensLabel = lens === "EXEC" ? "Executive Lens" : "Compliance Lens";

  // ── Document state ────────────────────────────────────────────────────────
  const [text, setText] = useState("");
  const [text2, setText2] = useState("");
  const source = "user";
  const [documentType, setDocumentType] = useState<DocumentTypeValue | "">("general_other");

  // ── Loading / error ───────────────────────────────────────────────────────
  const [loading, setLoading] = useState(false);
  const [loading2, setLoading2] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [error2, setError2] = useState<string | null>(null);

  // ── Results ──────────────────────────────────────────────────────────────
  const [result, setResult] = useState<ExecEvaluation | null>(null);
  const [result2, setResult2] = useState<ExecEvaluation | null>(null);

  // ── Calibrated boundary truth + consumer view-model (Chunk 5) ──────────
  const [calibrated, setCalibrated] = useState<CalibratedBoundaryResult | null>(null);
  const [calibrated2, setCalibrated2] = useState<CalibratedBoundaryResult | null>(null);
  const [executiveView, setExecutiveView] = useState<ExecutiveConsumerViewModel | null>(null);
  const [executiveView2, setExecutiveView2] = useState<ExecutiveConsumerViewModel | null>(null);

  // ── Analysis visibility (consumed by hooks) ───────────────────────────────
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showAnalysisA, setShowAnalysisA] = useState(false);
  const [showAnalysisB, setShowAnalysisB] = useState(false);

  // ── Date highlighting ─────────────────────────────────────────────────────
  const [showDates, setShowDates] = useState(false);
  const [showDates2, setShowDates2] = useState(false);
  const [highlightDates, setHighlightDates] = useState(false);
  const [highlightDates2, setHighlightDates2] = useState(false);

  // ── File upload ───────────────────────────────────────────────────────────
  const [uploadingFile, setUploadingFile] = useState<string | null>(null);
  const [uploadingFile2, setUploadingFile2] = useState<string | null>(null);
  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [uploadedFilename2, setUploadedFilename2] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef2 = useRef<HTMLInputElement>(null);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const reportRef = useRef<HTMLDivElement>(null);
  const verdictHeaderRef = useRef<HTMLDivElement>(null);

  // ── Tab state ─────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState<VerifyTabKey>("document");
  const [resultTab, setResultTab] = useState<string>("overview");
  const [viewMode, setViewMode] = useState<string>("document");

  React.useEffect(() => {
    if (viewMode === "analysis" && activeTab === "document") {
      setActiveTab("overview");
    }
  }, [viewMode, activeTab]);

  // ── Occurrence filtering ──────────────────────────────────────────────────
  const [filteredOccurrenceIds, setFilteredOccurrenceIds] = useState<string[] | undefined>(undefined);

  // ── Checklist / chat state ────────────────────────────────────────────────
  const [actionsChecked, setActionsChecked] = useState<Set<number>>(new Set());
  const [checklistAllChecked, setChecklistAllChecked] = useState(false);

  // ── Derived ───────────────────────────────────────────────────────────────
  const canRun = useMemo(() => text.trim().length > 0 && text.length <= 150_000, [text]);
  const canRun2 = useMemo(() => text2.trim().length > 0 && text2.length <= 150_000, [text2]);

  const extractedDates = useMemo(() => extractDates(text), [text]);
  const extractedDates2 = useMemo(() => extractDates(text2), [text2]);

  // Prefer calibrated composite score (authoritative); fallback to legacy calculation
  const compositeScore = executiveView
    ? executiveView.summary.composite
    : result?.scores
    ? Math.round(
        (result.scores.structural_integrity +
          result.scores.evidence_support +
          (100 - result.scores.exposure_risk)) /
          3
      )
    : null;

  const compositeScore2 = executiveView2
    ? executiveView2.summary.composite
    : result2?.scores
    ? Math.round(
        (result2.scores.structural_integrity +
          result2.scores.evidence_support +
          (100 - result2.scores.exposure_risk)) /
          3
      )
    : null;

  const flaggedPhrases = result?.reasons?.flatMap((r) => r.evidence || []) || [];
  const flaggedPhrases2 = result2?.reasons?.flatMap((r) => r.evidence || []) || [];

  const enrichedSpans = useMemo(
    () => (result ? buildEnrichedSpans(result.reasons, result.document_map) : []),
    [result]
  );
  const enrichedSpans2 = useMemo(
    () => (result2 ? buildEnrichedSpans(result2.reasons, result2.document_map) : []),
    [result2]
  );

  // Prefer calibrated verdict for color derivation
  const effectiveVerdict = executiveView ? executiveView.summary.verdictLabel : result?.verdict;
  const verdictColor = effectiveVerdict
    ? effectiveVerdict === "PASS"
      ? colors.pass.text
      : effectiveVerdict === "WARN"
      ? colors.warn.text
      : colors.fail.text
    : "transparent";

  const actionsTotal = useMemo(() => {
    if (!result) return 0;
    // Chunk 5: Use executiveView findings when available for severity-based action counts
    const verdict = executiveView ? executiveView.summary.verdictLabel : result.verdict;
    const findings = executiveView ? executiveView.findings.all : result.reasons;
    let c = 0;
    if (verdict === "FAIL") c++;
    if (findings.some((r: any) => (r.severity === "CRITICAL"))) c++;
    if (findings.some((r: any) => r.code === "EXEC_INTERNAL_CONTRADICTION")) c++;
    // Tags are only in legacy reasons; use result.reasons for tag-based actions
    // (tags are supplementary presentation data, not findings authority)
    if (result.reasons.some((r) => r.tags?.includes("evidence"))) c++;
    if (result.reasons.some((r) => r.tags?.includes("credibility"))) c++;
    if (result.reasons.some((r) => r.tags?.includes("decision"))) c++;
    if (result.reasons.some((r) => r.tags?.includes("manipulation"))) c++;
    if (result.reasons.some((r) => r.tags?.includes("logic") || r.tags?.includes("fallacy"))) c++;
    if (findings.filter((r: any) => r.severity === "HIGH").length > 2) c++;
    if (verdict === "WARN" || verdict === "PASS") c++;
    if (result.checklist) c += result.checklist.length;
    return c;
  }, [result, executiveView]);

  const checklistCount = result?.checklist?.length || 0;
  const actionStepCount = actionsTotal - checklistCount;
  const allActionsChecked = actionsChecked.size >= actionStepCount && actionStepCount > 0;
  const actionsRemaining = actionsTotal - actionsChecked.size - (checklistAllChecked ? checklistCount : 0);

  const evidenceCount =
    (result?.extractions?.namedClaims?.length || 0) +
    (result?.extractions?.internalEvidence?.length || 0);

  // Forced light palette for review view to prevent dark bleed.
  const reviewColors = useMemo(() => ({
    ...colors,
    bg: "#f7f5f0",
    cardBg: "#ffffff",
    sectionBg: "#ffffff",
    text: "#1a1814",
    textMuted: "#6b6560",
    textDim: "#8b8379",
    textBody: "#4b453f",
    border: "#e4dfd5",
    borderLight: "#eee8df",
  }), []);

  // ── Hooks ─────────────────────────────────────────────────────────────────
  const { onEvaluate, onEvaluateBoth } = useEvaluation({
    text,
    text2,
    lens,
    source,
    documentType,
    setLoading,
    setLoading2,
    setError,
    setError2,
    setResult,
    setResult2,
    setResultTab,
    setActionsChecked,
    setViewMode,
    setCalibrated,
    setCalibrated2,
    setExecutiveView,
    setExecutiveView2,
  });

  const repair = useRepairMode({ text, result, setResult, lens, source, documentType });
  const findingNav = useFindingNavigation({ setShowAnalysis, setHighlightDates });

  // ── File handlers ─────────────────────────────────────────────────────────
  function handleFileUpload(file: File, isSecond = false) {
    doFileUpload(file, {
      setText: isSecond ? setText2 : setText,
      setUploading: isSecond ? setUploadingFile2 : setUploadingFile,
      setFilename: isSecond ? setUploadedFilename2 : setUploadedFilename,
      setError: isSecond ? setError2 : setError,
      resetAnalysis: isSecond
        ? () => {
            setShowDates2(false);
            setHighlightDates2(false);
            setShowAnalysisB(false);
            setResult2(null);
          }
        : () => {
            setShowDates(false);
            setHighlightDates(false);
            setShowAnalysis(false);
            setResult(null);
          },
    });
  }

  function handleDrop(e: React.DragEvent, isSecond = false) {
    doDrop(e, (f) => handleFileUpload(f, isSecond));
  }

  // ── Export handlers ───────────────────────────────────────────────────────
  const exportToPDF = () =>
    exportToPDFUtil(
      { result: result!, compositeScore, verdictColor, lensLabel, lens, extractedDates, executiveView, calibrated },
      filteredOccurrenceIds
    );
  const exportCertificate = () =>
    exportCertificateUtil(
      { result: result!, compositeScore, lensLabel, text, executiveView, calibrated },
      filteredOccurrenceIds
    );
  const exportToWord = () =>
    exportToWordUtil(
      { result: result!, compositeScore, uploadedFilename, lens, executiveView, calibrated },
      filteredOccurrenceIds
    );

  // ── Tab change handler ────────────────────────────────────────────────────
  const handleTabChange = (t: VerifyTabKey) => {
    setActiveTab(t);
    if (t === "document") {
      setViewMode("document");
    } else {
      setViewMode("analysis");
      setResultTab(t);
    }
  };

  // ── New Run ───────────────────────────────────────────────────────────────
  const handleNewRun = () => {
    setText("");
    setResult(null);
    setCalibrated(null);
    setExecutiveView(null);
    setUploadedFilename(null);
    setViewMode("document");
    setResultTab("overview");
    setActiveTab("document");
    repair.resetRepairState();
  };

  // ── Compare mode ──────────────────────────────────────────────────────────
  if (mode === "compare") {
    return (
      <div style={{ minHeight: "100vh", backgroundColor: activeColors.bg, color: activeColors.text, fontFamily: "inherit" }}>
        <style>{responsiveStyles}</style>
        <CompareMode
          result={result}
          result2={result2}
          text={text}
          text2={text2}
          setText={setText}
          setText2={setText2}
          compositeScore={compositeScore}
          compositeScore2={compositeScore2}
          lens={lens}
          setMode={setMode}
          setResult2={setResult2}
          setShowAnalysisA={setShowAnalysisA}
          setShowAnalysisB={setShowAnalysisB}
          setUploadedFilename={setUploadedFilename}
          setUploadedFilename2={setUploadedFilename2}
          extractedDates={extractedDates}
          extractedDates2={extractedDates2}
          showDates={showDates}
          setShowDates={setShowDates}
          showDates2={showDates2}
          setShowDates2={setShowDates2}
          highlightDates={highlightDates}
          setHighlightDates={setHighlightDates}
          highlightDates2={highlightDates2}
          setHighlightDates2={setHighlightDates2}
          showAnalysisA={showAnalysisA}
          showAnalysisB={showAnalysisB}
          flaggedPhrases={flaggedPhrases}
          flaggedPhrases2={flaggedPhrases2}
          enrichedSpans={enrichedSpans}
          enrichedSpans2={enrichedSpans2}
          handleDrop={handleDrop}
          handleDragOver={handleDragOver}
          handleFileUpload={handleFileUpload}
          uploadingFile={uploadingFile || false}
          uploadingFile2={uploadingFile2 || false}
          uploadedFilename={uploadedFilename}
          uploadedFilename2={uploadedFilename2}
          fileInputRef={fileInputRef as React.RefObject<HTMLInputElement>}
          fileInputRef2={fileInputRef2 as React.RefObject<HTMLInputElement>}
          onEvaluateBoth={onEvaluateBoth}
          canRun={canRun}
          canRun2={canRun2}
          loading={loading}
          loading2={loading2}
        />
      </div>
    );
  }

  // ── Single mode ───────────────────────────────────────────────────────────
  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: LIGHT_BG,
        color: "#1a1814",
        fontFamily: "inherit",
        display: "flex",
      }}
    >
      <style>{responsiveStyles}</style>

      <VerifySidebar
        lens={lens}
        onLensChange={handleLensChange}
        documentType={documentType}
        setDocumentType={setDocumentType}
        canRun={canRun}
        loading={loading}
        onNewRun={handleNewRun}
        result={result}
        compositeScore={compositeScore}
        uploadedFilename={uploadedFilename}
      />

      <div
        style={{
          marginLeft: SIDEBAR_W,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minHeight: "100vh",
          backgroundColor: LIGHT_BG,
        }}
      >
        <VerifyTopbar
          documentType={documentType}
          lens={lens}
          result={result}
          uploadedFilename={uploadedFilename}
          onNewRun={handleNewRun}
          onExport={exportToPDF}
          onCompare={() => setMode("compare")}
          onReEvaluate={() => setMode("compare")}
        />

        <div
          ref={reportRef}
          style={{
            padding: "36px",
            maxWidth: 1120,
            width: "100%",
            background: LIGHT_BG,
            minHeight: "calc(100vh - 72px)",
          }}
        >
          {error && (
            <div
              style={{
                padding: 16,
                borderRadius: 12,
                border: `1px solid ${colors.fail.border}`,
                backgroundColor: colors.fail.bg,
                marginBottom: 16,
              }}
            >
              <strong>Error:</strong> {error}
            </div>
          )}

          {result && compositeScore !== null && (
            <div ref={verdictHeaderRef}>
              <VerdictHeader result={result} compositeScore={compositeScore} onSeverityClick={() => handleTabChange("findings")} />
            </div>
          )}

          <VerifyTabBar
            activeTab={activeTab}
            setActiveTab={handleTabChange}
            hasResult={!!result}
            findingsCount={executiveView ? executiveView.findings.active.length : (result?.reasons?.length || 0)}
            evidenceCount={evidenceCount}
            actionsRemaining={actionsRemaining}
          />

          {/* ── Document Tab ── */}
          {activeTab === "document" &&
            (result ? (
              <div style={{ background: LIGHT_BG }}>
                <DocumentReviewView
                  text={text}
                  result={result}
                  compositeScore={compositeScore!}
                  enrichedSpans={enrichedSpans}
                  colors={reviewColors}
                  severityColors={severityColors}
                  plainEnglish={PLAIN_ENGLISH}
                  highlightPhrasesRich={highlightPhrasesRich}
                  onSwitchToAnalysis={() => handleTabChange("overview")}
                  appliedRepairs={repair.appliedRepairs}
                  viewMode={"analysis"}
                  onFilterChange={setFilteredOccurrenceIds}
                  executiveView={executiveView}
                />
              </div>
            ) : (
              <DocumentInputView
                text={text}
                setText={(v) => {
                  setText(v);
                  setUploadedFilename(null);
                }}
                uploadingFile={uploadingFile}
                uploadedFilename={uploadedFilename}
                canRun={canRun}
                loading={loading}
                onEvaluate={() => onEvaluate(false)}
                onFileUpload={(f) => handleFileUpload(f, false)}
                onDrop={(e) => handleDrop(e, false)}
                onDragOver={handleDragOver}
              />
            ))}

          {/* ── Overview Tab ── */}
          {activeTab === "overview" && result && compositeScore !== null && (
            <>
              <OverviewTab
                result={result}
                compositeScore={compositeScore}
                lens={lens}
                verdictHeaderRef={verdictHeaderRef}
                onSeverityClick={() => handleTabChange("findings")}
                executiveView={executiveView}
              />
              {result.calibrated && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
                  <DocumentTypeIndicator calibrated={result.calibrated} />
                  <HeadlineRiskPanel headlineRisk={result.calibrated.headlineRisk} />
                </div>
              )}
            </>
          )}

          {/* ── Findings Tab ── */}
          {activeTab === "findings" && result && (
            <FindingsTab
              result={result}
              actionBucketsRef={findingNav.actionBucketsRef}
              onFindingClick={findingNav.handleFindingClick}
              onSwitchToDocument={() => handleTabChange("document")}
              executiveView={executiveView}
            />
          )}

          {/* ── Repair Tab ── */}
          {activeTab === "repair" && result && (
            <RepairTab
              result={result}
              text={text}
              repairedText={repair.repairedText}
              compositeScore={compositeScore}
              lens={lens}
              appliedRepairs={repair.appliedRepairs}
              expandedRepairCard={repair.expandedRepairCard}
              setExpandedRepairCard={repair.setExpandedRepairCard}
              repairOptions={repair.repairOptions}
              loadingRepairOptions={repair.loadingRepairOptions}
              manualEditText={repair.manualEditText}
              setManualEditText={repair.setManualEditText}
              repairError={repair.repairError}
              setRepairError={repair.setRepairError}
              reScoring={repair.reScoring}
              scoreHistory={repair.scoreHistory}
              repairSort={repair.repairSort}
              setRepairSort={repair.setRepairSort}
              repairFilter={repair.repairFilter}
              setRepairFilter={repair.setRepairFilter}
              repairDocRef={repair.repairDocRef}
              severityOrder={severityOrder}
              getEvidenceSentence={getEvidenceSentence}
              formatReasonCodeName={formatReasonCodeName}
              generateRepairOptions={repair.generateRepairOptions}
              applyRepair={repair.applyRepair}
              reScoreDocument={repair.reScoreDocument}
            />
          )}

          {/* ── Evidence Tab ── */}
          {activeTab === "evidence" && result && <EvidenceTab result={result} />}

          {/* ── Checklist Tab ── */}
          {activeTab === "actions" && result && (
            <ChecklistTab
              result={result}
              documentType={documentType}
              theme={uiTheme}
              checklistAllChecked={checklistAllChecked}
              setChecklistAllChecked={setChecklistAllChecked}
              actionsChecked={actionsChecked}
              setActionsChecked={setActionsChecked}
              allActionsChecked={allActionsChecked}
              actionStepCount={actionStepCount}
            />
          )}

          {/* ── Review Tab ── */}
          {activeTab === "review" && result && (
            <ReviewTab
              result={result}
              source={source}
              documentType={documentType}
              text={text}
              exportToPDF={exportToPDF}
              exportToWord={exportToWord}
              exportCertificate={exportCertificate}
            />
          )}

          <div
            style={{
              marginTop: 48,
              paddingTop: 24,
              borderTop: "1px solid #ddd6c9",
              fontSize: 11,
              color: "#8b8379",
              display: "flex",
              justifyContent: "space-between",
              background: LIGHT_BG,
            }}
          >
            <span>© 2026 Klaritee — Deterministic Intelligence</span>
            <span>Engine v0.7.0 · {lensLabel}</span>
          </div>
        </div>
      </div>
    </div>
  );
}