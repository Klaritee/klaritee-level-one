"use client";

import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { type ResultView } from "@/components/results/ResultTabs";
import ResultWorkspace from "@/components/results/ResultWorkspace";
import WorkspaceShell from "@/components/workspace/WorkspaceShell";
import type { CraneShoreeTermAnalysisResult } from "@/src/craneShoree/terms/types";
import {
  FILE_INPUT_ACCEPT,
  handleDrop,
  handleDragOver,
  handleFileUpload,
} from "@/lib/fileUploadUtils";

export default function FocusDashboard() {
  const [resultView, setResultView] = useState<ResultView>("brief");
  const [text, setText] = useState("");
  const [filename, setFilename] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [contractResult, setContractResult] = useState<CraneShoreeTermAnalysisResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const uploadCallbacks = {
    onText: (value: string) => {
      setText(value);
      setUploadError(null);
    },
    onError: (message: string) => setUploadError(message),
    onLoading: (loading: boolean) => setIsUploading(loading),
    onFilename: (name: string) => setFilename(name),
  };

  const handleNewAnalysis = () => {
    setResultView("brief");
    setText("");
    setFilename(null);
    setUploadError(null);
    setAnalysisError(null);
    setContractResult(null);
  };

  const runAnalysis = async () => {
    if (!text.trim() || isAnalyzing || isUploading) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch("/api/analyze/contract", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
            ? payload.error
            : "Contract analysis failed.";
        throw new Error(message);
      }

      setResultView("brief");
      setContractResult(payload as CraneShoreeTermAnalysisResult);
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : "Contract analysis failed.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const canRun =
    text.trim().length > 0 &&
    !isUploading &&
    !isAnalyzing;

  const hasResult = contractResult !== null;

  return (
    <WorkspaceShell sidebar={{ onNewAnalysis: handleNewAnalysis }}>
      <main
        className={
          hasResult
            ? "flex-1 min-w-0 min-h-screen"
            : "flex-1 min-w-0 min-h-screen flex items-center justify-center px-5 py-10 md:px-10"
        }
        onDrop={(event) => handleDrop(event, uploadCallbacks)}
        onDragOver={handleDragOver}
      >
        {hasResult ? (
          <ResultWorkspace
            contractResult={contractResult}
            resultView={resultView}
            onResultViewChange={setResultView}
            onNewAnalysis={handleNewAnalysis}
          />
        ) : (
          <section className="w-full max-w-[720px]">
            <h1
              className="m-0 mb-8 text-center text-[26px] leading-[32px] font-normal tracking-[-0.02em] text-foreground"
              style={{ fontFamily: "var(--focus-ui-font)" }}
            >
              What are you checking today?
            </h1>

            <div
              className="w-full bg-white rounded-[14px] border border-black/[0.06] p-5 flex flex-col gap-3"
              style={{
                boxShadow:
                  "0 1px 2px rgba(17,16,15,0.03), 0 16px 36px rgba(17,16,15,0.07)",
              }}
            >
              <textarea
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  if (filename) setFilename(null);
                }}
                placeholder="Paste a contract here"
                aria-label="Content to check"
                className="w-full min-h-[140px] resize-y border-0 outline-none bg-transparent text-[15px] leading-[1.5] text-foreground placeholder:text-muted-foreground"
                style={{ fontFamily: "var(--focus-ui-font)" }}
              />

              {filename && (
                <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-background text-[13px] text-muted-foreground">
                  <span className="truncate">{filename}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFilename(null);
                      setText("");
                    }}
                    className="shrink-0 underline"
                  >
                    Remove
                  </button>
                </div>
              )}

              {uploadError && (
                <p className="m-0 text-xs text-critical-red">{uploadError}</p>
              )}

              {analysisError && (
                <p className="m-0 text-xs text-critical-red">{analysisError}</p>
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-full border border-border bg-white text-muted-foreground hover:text-foreground hover:bg-[#f3f0ea] transition-colors"
                  aria-label="Attach document"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={FILE_INPUT_ACCEPT}
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleFileUpload(file, uploadCallbacks);
                    event.target.value = "";
                  }}
                />

                <button
                  type="button"
                  onClick={() => void runAnalysis()}
                  disabled={!canRun}
                  className="ml-auto w-10 h-10 shrink-0 inline-flex items-center justify-center rounded-full border-0 bg-foreground text-white text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Run assessment"
                >
                  {isUploading || isAnalyzing ? "…" : "▶"}
                </button>
              </div>
            </div>
          </section>
        )}
      </main>
    </WorkspaceShell>
  );
}
