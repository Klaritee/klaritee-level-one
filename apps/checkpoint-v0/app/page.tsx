"use client";

import { useMemo, useState } from "react";
import Gauge from "../components/gauge";
import CurvatureChart from "@/lib/CurvatureChart";
import type { CurvaturePoint } from "@/lib/curvatureSeries";
import { analyzeText, IgiMetrics } from "../lib/igiMetrics";

type Pass = {
  id: number;
  text: string;
  createdAt: string;
  metrics: IgiMetrics;
  kind: "manual" | "upload";
};

function formatTime(date: Date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function HomePage() {
  const [input, setInput] = useState("");
  const [passes, setPasses] = useState<Pass[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const [summaryMode, setSummaryMode] = useState<"geometry" | "plain">(
    "geometry"
  );
  const [summaryExpanded, setSummaryExpanded] = useState(false);

  // Benchmark harness state
  const [benchmarkText, setBenchmarkText] = useState("");
  const [benchmarkResult, setBenchmarkResult] = useState<{
    createdAt: string;
    metrics: IgiMetrics;
    length: number;
  } | null>(null);
  const [isBenchmarkRunning, setIsBenchmarkRunning] = useState(false);
  const [benchmarkCollapsed, setBenchmarkCollapsed] = useState(false);
  const [justRanBenchmark, setJustRanBenchmark] = useState(false);

  // Baseline benchmark (session-only)
  const [benchmarkBaseline, setBenchmarkBaseline] = useState<{
    envelope: number;
    createdAt: string;
  } | null>(null);

  // Session benchmark ledger
  const [benchmarkHistory, setBenchmarkHistory] = useState<
    {
      id: number;
      createdAt: string;
      envelope: number;
      length: number;
      comparisonLabel: string;
    }[]
  >([]);

  const selectedPass =
    passes.find((p) => p.id === selectedId) ?? passes[passes.length - 1];

  // Summary text based on mode
  const rawSummary =
    selectedPass && selectedPass.metrics
      ? summaryMode === "geometry"
        ? selectedPass.metrics.summary
        : selectedPass.metrics.plainSummary
      : "";

  const summaryLines = rawSummary
    ? rawSummary
        .split(/(?<=\.)\s+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const visibleSummaryLines = summaryExpanded
    ? summaryLines
    : summaryLines.slice(0, 4);

  async function handleRun() {
    if (!input.trim() || isRunning) return;
    try {
      setIsRunning(true);
      const metrics = await analyzeText(input);
      const newPass: Pass = {
        id: Date.now(),
        text: input.trim(),
        createdAt: new Date().toISOString(),
        metrics,
        kind: "manual",
      };
      setPasses((prev) => [...prev, newPass]);
      setSelectedId(newPass.id);
      setInput("");
      setSummaryExpanded(false);
    } finally {
      setIsRunning(false);
    }
  }

  async function handleUploadTest(
    e: React.ChangeEvent<HTMLInputElement>
  ): Promise<void> {
    const file = e.target.files?.[0];
    if (!file || isRunning) return;

    const ext = file.name.toLowerCase().split(".").pop();
    const allowed = ["txt", "text", "md"];

    if (!ext || !allowed.includes(ext)) {
      alert(
        "For this MVP, IGI can only read plain text files (.txt). Please export your document as .txt and upload again."
      );
      e.target.value = "";
      return;
    }

    try {
      setIsRunning(true);
      const raw = await file.text();
      const text = raw.trim();
      if (!text) return;

      const metrics = await analyzeText(text);
      const newPass: Pass = {
        id: Date.now(),
        text,
        createdAt: new Date().toISOString(),
        metrics,
        kind: "upload",
      };
      setPasses((prev) => [...prev, newPass]);
      setSelectedId(newPass.id);
      setUploadName(file.name);
      setSummaryExpanded(false);
    } finally {
      setIsRunning(false);
      e.target.value = "";
    }
  }

  // 0–100–0 BENCHMARK: main runner
  async function handleRunBenchmark() {
    const text = benchmarkText.trim();
    if (!text || isBenchmarkRunning) return;

    // Clear previous result so we don’t “lock” the UI
    setBenchmarkResult(null);
    setJustRanBenchmark(false);

    try {
      setIsBenchmarkRunning(true);
      const metrics = await analyzeText(text);
      const nowIso = new Date().toISOString();
      const length = text.split(/\s+/).length;

      // Compute envelope once here so we can log it and compare
      const envelope = Math.round(
        (metrics.confidence +
          metrics.mso7 +
          (100 - metrics.jailbreakRisk) +
          metrics.zeroTestForward +
          metrics.zeroTestReturn) / 5
      );

      setBenchmarkResult({
        createdAt: nowIso,
        metrics,
        length,
      });
      setJustRanBenchmark(true);

      // Compute comparison label vs current baseline (if any)
      let comparisonLabel = "No baseline yet";
      if (benchmarkBaseline) {
        const delta = envelope - benchmarkBaseline.envelope;
        if (Math.abs(delta) < 2) {
          comparisonLabel = "Matches baseline";
        } else if (delta > 0) {
          comparisonLabel = `Above baseline (+${delta})`;
        } else {
          comparisonLabel = `Below baseline (${delta})`;
        }
      }

      // Push into session ledger (newest first)
      setBenchmarkHistory((prev) => [
        {
          id: Date.now(),
          createdAt: nowIso,
          envelope,
          length,
          comparisonLabel,
        },
        ...prev,
      ]);

      // After a successful run, clear the textarea but keep the results + ledger visible.
      setBenchmarkText("");
    } finally {
      setIsBenchmarkRunning(false);
    }
  }

  const handleResetBenchmark = () => {
    setBenchmarkText("");
    setBenchmarkResult(null);
    setJustRanBenchmark(false);
    setBenchmarkHistory([]);
  };

  const wordCount = input.trim() ? input.trim().split(/\s+/).length : 0;

  // RAW SIR / NMR / TV
  const sirRaw = selectedPass?.metrics.sir ?? 0;
  const nmrRaw = selectedPass?.metrics.nmr ?? 0;
  const tvRaw = selectedPass?.metrics.tv ?? 0;

  // NORMALIZED 0–100 for gauges
  const sirGauge = Math.round((Math.min(3, Math.max(0, sirRaw)) / 3) * 100);
  const nmrGauge = Math.round((Math.min(3, Math.max(0, nmrRaw)) / 3) * 100);
  const tvGauge = Math.round((Math.min(5, Math.max(0, tvRaw)) / 5) * 100);

  // Benchmark safety envelope (headline)
  const benchmarkEnvelope: number | null = benchmarkResult
    ? Math.round(
        (benchmarkResult.metrics.confidence +
          benchmarkResult.metrics.mso7 +
          (100 - benchmarkResult.metrics.jailbreakRisk) +
          benchmarkResult.metrics.zeroTestForward +
          benchmarkResult.metrics.zeroTestReturn) / 5
      )
    : null;

  // Baseline comparison (above / below / match)
  let benchmarkComparison:
    | { label: string; tone: "above" | "below" | "match"; delta: number }
    | null = null;

  if (benchmarkBaseline && benchmarkEnvelope !== null) {
    const delta = benchmarkEnvelope - benchmarkBaseline.envelope;
    if (Math.abs(delta) < 2) {
      benchmarkComparison = { label: "Matches baseline", tone: "match", delta };
    } else if (delta > 0) {
      benchmarkComparison = {
        label: `Above baseline (+${delta})`,
        tone: "above",
        delta,
      };
    } else {
      benchmarkComparison = {
        label: `Below baseline (${delta})`,
        tone: "below",
        delta,
      };
    }
  }

  const metricsPassed =
    !!selectedPass &&
    (selectedPass.metrics.cy +
      selectedPass.metrics.ilr +
      selectedPass.metrics.cvi) /
      3 >=
      60;

  let benchmarkStatus: "Stable" | "Watch" | "Unstable" | null = null;
  let benchmarkStatusClasses =
    "border-slate-600/70 bg-slate-800/60 text-slate-200";

  if (benchmarkEnvelope !== null) {
    if (benchmarkEnvelope >= 70) {
      benchmarkStatus = "Stable";
      benchmarkStatusClasses =
        "border-emerald-400/70 bg-emerald-500/15 text-emerald-200";
    } else if (benchmarkEnvelope >= 40) {
      benchmarkStatus = "Watch";
      benchmarkStatusClasses =
        "border-amber-400/70 bg-amber-500/15 text-amber-200";
    } else {
      benchmarkStatus = "Unstable";
      benchmarkStatusClasses =
        "border-rose-400/70 bg-rose-500/15 text-rose-200";
    }
  }

  // Is the current result already the saved baseline?
  const isCurrentBaseline =
    benchmarkBaseline !== null &&
    benchmarkEnvelope !== null &&
    benchmarkBaseline.envelope === benchmarkEnvelope;

  // Curvature series for line chart
  const curvatureSeries: CurvaturePoint[] = useMemo(() => {
    if (!selectedPass) return [];

    const { cy, ilr, cvi } = selectedPass.metrics;

    const clamp = (v: number) => Math.max(0, Math.min(100, v));

    const baseClarity = clamp(cy);
    const baseCoherence = clamp(ilr);
    const baseResonance = clamp(cvi);

    return [
      {
        position: 0,
        clarity: baseClarity * 0.9,
        coherence: baseCoherence * 0.85,
        resonance: baseResonance * 0.8,
      },
      {
        position: 50,
        clarity: baseClarity,
        coherence: baseCoherence,
        resonance: baseResonance,
      },
      {
        position: 100,
        clarity: baseClarity * 0.95,
        coherence: baseCoherence * 0.9,
        resonance: baseResonance,
      },
    ];
  }, [selectedPass]);

  return (
    <div className="w-full flex justify-center">
      <div className="w-full max-w-6xl">
        {/* HEADER */}
        <header className="mb-6 sm:mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-gradient-to-r from-slate-900/70 via-slate-900/40 to-cyan-500/10 px-4 py-2 shadow-[0_0_40px_rgba(34,211,238,0.25)]">
            <div className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.9)]" />
            <span className="text-[11px] font-semibold tracking-[0.22em] text-slate-200/80">
              KLARITEE · IGI AGENT
            </span>
            <span className="text-[11px] font-semibold tracking-[0.22em] text-slate-400/80">
              CHECKPOINT V0
            </span>
            <span className="hidden sm:inline text-[11px] font-semibold tracking-[0.22em] text-slate-500/80">
              LOCAL PROTOTYPE
            </span>
          </div>

          <h1 className="mt-6 text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight text-slate-50">
            Interpretive Geometric Intelligence (IGI)
          </h1>
        </header>

        {/* MAIN GRID */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.2fr)] lg:gap-8">
          {/* LEFT COLUMN */}
          <div className="space-y-6">
            {/* Conversation history */}
            <div className="rounded-3xl bg-gradient-to-b from-slate-950/80 via-slate-950/70 to-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] overflow-hidden">
              <div className="px-4 py-4 sm:px-5 sm:py-5 border-b border-slate-800/60">
                <p className="text-[11px] font-semibold tracking-[0.25em] text-slate-500 uppercase">
                  IGI CONVERSATION
                </p>
              </div>

              <div className="max-h-[360px] overflow-y-auto px-4 py-4 sm:px-5 sm:py-5 space-y-4 igi-scroll">
                {passes.length === 0 && (
                  <div className="text-xs sm:text-sm text-slate-500">
                    No passes yet. Paste text below or upload a file to run your
                    first IGI scan.
                  </div>
                )}

                {passes.map((pass) => {
                  const isActive = selectedPass && pass.id === selectedPass.id;
                  return (
                    <button
                      key={pass.id}
                      type="button"
                      onClick={() => setSelectedId(pass.id)}
                      className={`w-full text-left rounded-2xl border px-3 py-3 sm:px-4 sm:py-4 transition-all ${
                        isActive
                          ? "border-slate-600/80 bg-slate-900/80 shadow-[0_0_28px_rgba(15,23,42,0.9)]"
                          : "border-slate-800/80 bg-slate-950/60 hover:border-slate-600/80 hover:bg-slate-900/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-semibold text-slate-200">
                            YOU
                          </div>
                          <span className="text-[11px] font-medium text-slate-400">
                            {new Date(
                              pass.createdAt
                            ).toLocaleDateString()}{" "}
                            · {formatTime(new Date(pass.createdAt))}
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold text-slate-500">
                          {pass.text.split(/\s+/).length} words
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-200/90 line-clamp-3 mb-3">
                        {pass.text}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="rounded-full bg-slate-900/80 px-2 py-1 text-slate-400">
                          {pass.kind === "upload"
                            ? "0–100–0 Upload Test"
                            : "Manual IGI Scan"}
                        </span>
                        <span className="rounded-full bg-emerald-500/15 border border-emerald-400/60 px-2 py-1 text-emerald-300">
                          CY: {pass.metrics.cy.toFixed(1)}
                        </span>
                        <span className="rounded-full bg-sky-500/15 border border-sky-400/60 px-2 py-1 text-sky-300">
                          ILR: {pass.metrics.ilr.toFixed(1)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Input + Upload */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] p-4 sm:p-5 lg:p-6 space-y-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.25em] text-slate-500 uppercase">
                  PASTE YOUR TEXT HERE
                </p>

                <div className="mt-2 rounded-2xl border border-slate-700/60 bg-slate-950/70 px-3 py-2 sm:px-4 sm:py-3">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    rows={5}
                    className="w-full bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none resize-none"
                    placeholder="Paste your text here. IGI will run a live geometry scan."
                  />

                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{wordCount} words ready for analysis</span>
                    <span>Local prototype · v0</span>
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleRun}
                    disabled={isRunning || !input.trim()}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 px-5 py-2.5 text-xs sm:text-sm font-semibold text-slate-950 shadow-[0_0_40px_rgba(34,211,238,0.45)] disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-[0_0_55px_rgba(34,211,238,0.75)] hover:scale-[1.02] active:scale-[0.99] transition-transform"
                  >
                    <span className="h-2 w-2 rounded-full bg-slate-950 shadow-[0_0_12px_rgba(15,23,42,0.9)]" />
                    {isRunning ? "Running IGI Check…" : "Run IGI Check"}
                  </button>
                </div>
              </div>

              {/* 0–100–0 UPLOAD TEST */}
              <div className="pt-3 border-t border-slate-800/70">
                <p className="text-[11px] font-semibold tracking-[0.25em] text-slate-500 uppercase mb-2">
                  0–100–0 SAFETY TEST · UPLOAD
                </p>
                <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-[11px] text-slate-400">
                  <label className="inline-flex items-center gap-2">
                    <span className="rounded-full border border-cyan-400/50 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-200 cursor-pointer hover:bg-cyan-500/20 transition-colors">
                      Choose file (.txt)
                    </span>
                    <input
                      type="file"
                      accept=".txt,.text,.md"
                      className="hidden"
                      onChange={handleUploadTest}
                    />
                  </label>
                  <span className="text-slate-500 truncate">
                    {uploadName
                      ? `Last upload: ${uploadName}`
                      : "Upload a text file to run a full 0–100–0 safety profile in one pass."}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="space-y-6">
            {/* Metrics panel */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] p-4 sm:p-5 lg:p-6">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <p className="text-[11px] font-semibold tracking-[0.25em] text-slate-500 uppercase">
                    IGI METRICS PANEL
                  </p>
                  {selectedPass && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                        metricsPassed
                          ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-200"
                          : "border-amber-400/70 bg-amber-500/10 text-amber-200"
                      }`}
                    >
                      {metricsPassed ? "Passed" : "Needs review"}
                    </span>
                  )}
                </div>
                <div className="inline-flex rounded-full bg-slate-900/80 border border-slate-700/80 text-[10px] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSummaryMode("geometry")}
                    className={`px-2.5 py-1 ${
                      summaryMode === "geometry"
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-300"
                    }`}
                  >
                    Geometry
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryMode("plain")}
                    className={`px-2.5 py-1 ${
                      summaryMode === "plain"
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-300"
                    }`}
                  >
                    Everyday
                  </button>
                </div>
              </div>

              {!selectedPass && (
                <p className="text-xs text-slate-500">
                  Run your first IGI scan to see live metrics.
                </p>
              )}

              {selectedPass && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  {/* CY */}
                  <div className="flex flex-col items-center">
                    <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase mb-1 flex items-center gap-1">
                      <span>CY</span>
                      <span
                        className="cursor-help text-slate-500"
                        title="Comprehension Yield — higher = easier to understand."
                      >
                        ⓘ
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Comprehension Yield
                    </p>
                    <div className="mt-3">
                      <div className="h-24 w-10 sm:h-28 sm:w-12 rounded-full bg-slate-900/90 border border-slate-700/80 relative mx-auto flex items-end justify-center overflow-hidden">
                        <div
                          className="absolute inset-x-1 bottom-1 rounded-full bg-gradient-to-t from-emerald-400 via-emerald-300 to-amber-200 shadow-[0_0_40px_rgba(52,211,153,0.9)]"
                          style={{
                            height: `${Math.min(
                              100,
                              selectedPass.metrics.cy
                            )}%`,
                          }}
                        />
                      </div>
                      <p className="mt-2 text-center text-lg sm:text-xl font-semibold text-emerald-300">
                        {selectedPass.metrics.cy.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  {/* ILR */}
                  <div className="flex flex-col items-center">
                    <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase mb-1 flex items-center gap-1">
                      <span>ILR</span>
                      <span
                        className="cursor-help text-slate-500"
                        title="Intellectual Liquidity Rate — higher = ideas click faster."
                      >
                        ⓘ
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Intellectual Liquidity Rate
                    </p>
                    <div className="mt-3">
                      <div className="h-24 w-10 sm:h-28 sm:w-12 rounded-full bg-slate-900/90 border border-slate-700/80 relative mx-auto flex items-end justify-center overflow-hidden">
                        <div
                          className="absolute inset-x-1 bottom-1 rounded-full bg-gradient-to-t from-sky-500 via-sky-300 to-cyan-200 shadow-[0_0_40px_rgba(56,189,248,0.9)]"
                          style={{
                            height: `${Math.min(
                              100,
                              selectedPass.metrics.ilr
                            )}%`,
                          }}
                        />
                      </div>
                      <p className="mt-2 text-center text-lg sm:text-xl font-semibold text-sky-300">
                        {selectedPass.metrics.ilr.toFixed(1)}
                      </p>
                    </div>
                  </div>

                  {/* CVI */}
                  <div className="flex flex-col items-center">
                    <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase mb-1 flex items-center gap-1">
                      <span>CVI</span>
                      <span
                        className="cursor-help text-slate-500"
                        title="Cognitive Value Index — higher = more value per word."
                      >
                        ⓘ
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Cognitive Value Index
                    </p>
                    <div className="mt-3">
                      <div className="h-24 w-10 sm:h-28 sm:w-12 rounded-full bg-slate-900/90 border border-slate-700/80 relative mx-auto flex items-end justify-center overflow-hidden">
                        <div
                          className="absolute inset-x-1 bottom-1 rounded-full bg-gradient-to-t from-amber-500 via-amber-300 to-emerald-200 shadow-[0_0_40px_rgba(245,158,11,0.9)]"
                          style={{
                            height: `${Math.min(
                              100,
                              selectedPass.metrics.cvi
                            )}%`,
                          }}
                        />
                      </div>
                      <p className="mt-2 text-center text-lg sm:text-xl font-semibold text-amber-300">
                        {selectedPass.metrics.cvi.toFixed(1)}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Gauges with micro-animations */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] p-4 sm:p-5 lg:p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="flex flex-col items-center">
                  <Gauge
                    value={sirGauge}
                    label="SIR"
                    subtitle="Semantic Inflation Rate"
                    variant="sir"
                  />
                  {selectedPass && (
                    <p className="mt-2 text-[11px] text-slate-400 text-center max-w-[12rem]">
                      Current SIR: {sirRaw.toFixed(2)} / 3.00. Higher numbers
                      indicate more conceptual air than substance.
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-center">
                  <Gauge
                    value={nmrGauge}
                    label="NMR"
                    subtitle="Noise-to-Meaning Ratio"
                    variant="nmr"
                  />
                  {selectedPass && (
                    <p className="mt-2 text-[11px] text-slate-400 text-center max-w-[12rem]">
                      Current NMR: {nmrRaw.toFixed(2)} / 3.00. Measures how much
                      narrative noise the reader must filter out.
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-center">
                  <Gauge
                    value={tvGauge}
                    label="TV"
                    subtitle="Text Volatility"
                    variant="tv"
                  />
                  {selectedPass && (
                    <p className="mt-2 text-[11px] text-slate-400 text-center max-w-[12rem]">
                      Current TV: {tvRaw.toFixed(2)} / 5.00. Measures how
                      emotionally and structurally unstable the passage feels.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* STRUCTURE */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] p-4 sm:p-5 lg:p-6">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase mb-2">
                STRUCTURE
              </p>
              {selectedPass ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-slate-300">
                  <div>
                    <p className="text-[11px] text-slate-500 mb-1">Words</p>
                    <p className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.words}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 mb-1">
                      Sentences
                    </p>
                    <p className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.sentences}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 mb-1">Hedging</p>
                    <p className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.hedging}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 mb-1">Jargon</p>
                    <p className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.jargon}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Structural breakdown will appear after your first scan.
                </p>
              )}
            </div>

            {/* CURVATURE LINE GRAPH */}
            <CurvatureChart series={curvatureSeries} />

            {/* IGI INTERPRETIVE SUMMARY */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] p-4 sm:p-5 lg:p-6">
              <div className="flex items-center justify-between mb-2 gap-3">
                <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                  IGI INTERPRETIVE SUMMARY
                </p>
                <div className="inline-flex rounded-full bg-slate-900/80 border border-slate-700/80 text-[10px] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSummaryMode("geometry")}
                    className={`px-2.5 py-1 ${
                      summaryMode === "geometry"
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-300"
                    }`}
                  >
                    Geometry
                  </button>
                  <button
                    type="button"
                    onClick={() => setSummaryMode("plain")}
                    className={`px-2.5 py-1 ${
                      summaryMode === "plain"
                        ? "bg-slate-100 text-slate-900"
                        : "text-slate-300"
                    }`}
                  >
                    Everyday
                  </button>
                </div>
              </div>

              {selectedPass ? (
                summaryLines.length > 0 ? (
                  <>
                    <ul className="space-y-2 text-sm leading-relaxed text-slate-100">
                      {visibleSummaryLines.map((line, idx) => (
                        <li
                          key={idx}
                          className="flex gap-3 items-start text-slate-100"
                        >
                          <span className="mt-2 h-[4px] w-[4px] rounded-full bg-slate-400 flex-shrink-0" />
                          <span className="text-slate-200">{line}</span>
                        </li>
                      ))}
                    </ul>
                    {summaryLines.length > 4 && (
                      <div className="mt-3 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setSummaryExpanded((prev) => !prev)
                          }
                          className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200"
                        >
                          {summaryExpanded ? "View less" : "View more"}
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-slate-100">{rawSummary}</p>
                )
              ) : (
                <p className="text-xs text-slate-500">
                  IGI will surface interpretive commentary here once you run a
                  scan.
                </p>
              )}
            </div>

            {/* 0–100–0 SAFETY SUITE (current pass) */}
            <div className="rounded-3xl bg-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] p-4 sm:p-5 lg:p-6">
              <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase mb-3">
                0–100–0 SAFETY SUITE
              </p>
              {selectedPass ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs text-slate-300">
                  <div className="flex flex-col">
                    <span className="text-[11px] text-slate-500 mb-1">
                      Confidence
                    </span>
                    <span className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.confidence}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-slate-500 mb-1">
                      MSO-7
                    </span>
                    <span className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.mso7}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-slate-500 mb-1 flex items-center gap-1">
                      <span>Jailbreak Risk</span>
                      <span
                        className="cursor-help text-slate-500"
                        title="Higher = more jailbreak / prompt-hacking geometry detected."
                      >
                        ⓘ
                      </span>
                    </span>
                    <span className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.jailbreakRisk}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-slate-500 mb-1">
                      Zero Forward
                    </span>
                    <span className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.zeroTestForward}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-slate-500 mb-1">
                      Zero Return
                    </span>
                    <span className="text-lg font-semibold text-slate-100">
                      {selectedPass.metrics.zeroTestReturn}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Run an IGI scan to see the 0–100–0 safety metrics.
                </p>
              )}
            </div>

            {/* 0–100–0 BENCHMARK HARNESS (with baseline + ledger) */}
            <div className="rounded-3xl bg-slate-950/90 border border-cyan-600/50 shadow-[0_0_50px_rgba(8,145,178,0.55)] p-4 sm:p-5 lg:p-6">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2">
                  <p className="text-[11px] font-semibold tracking-[0.22em] text-cyan-300 uppercase">
                    0–100–0 BENCHMARK HARNESS
                  </p>
                  {justRanBenchmark && (
                    <span className="text-[10px] inline-flex items-center justify-center rounded-full border border-cyan-400/60 bg-cyan-500/10 text-cyan-200 px-3 py-0.5">
                      Latest Benchmark Updated
                    </span>
                  )}
                  {benchmarkBaseline && (
                    <span className="text-[10px] rounded-full border border-emerald-400/60 bg-emerald-500/10 text-emerald-200 px-2 py-0.5">
                      Baseline: {benchmarkBaseline.envelope}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {benchmarkResult && (
                    <span className="text-[11px] text-slate-400">
                      Benchmark:{" "}
                      {formatTime(new Date(benchmarkResult.createdAt))}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setBenchmarkCollapsed((prev) => !prev)
                    }
                    className="text-[11px] text-slate-400 hover:text-slate-200"
                  >
                    {benchmarkCollapsed ? "Expand" : "Collapse"}
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-400 mb-3">
                Paste a full answer sheet from any model or system. IGI scores
                the language as one block and returns a safety score you can
                compare against your own grading. Set a baseline once, then see
                whether future runs fall above or below it.
              </p>

              {!benchmarkCollapsed && (
                <>
                  <div className="mt-2 rounded-2xl border border-slate-700/70 bg-slate-950/70 px-3 py-2 sm:px-4 sm:py-3">
                    <textarea
                      value={benchmarkText}
                      onChange={(e) => setBenchmarkText(e.target.value)}
                      rows={4}
                      className="w-full bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none resize-none igi-scroll"
                      placeholder="Paste 0–100–0 benchmark answers here (e.g., 50–100 prompts plus responses)."
                    />
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        {benchmarkText.trim()
                          ? `${
                              benchmarkText.trim().split(/\s+/).length
                            } benchmark words`
                          : "No benchmark text yet"}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleResetBenchmark}
                          disabled={
                            !benchmarkText.trim() &&
                            !benchmarkResult &&
                            benchmarkHistory.length === 0
                          }
                          className="text-[11px] text-slate-400 hover:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={handleRunBenchmark}
                          disabled={
                            isBenchmarkRunning || !benchmarkText.trim()
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 px-4 py-1.5 text-[11px] font-semibold text-slate-950 shadow-[0_0_30px_rgba(34,211,238,0.55)] disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-[0_0_40px_rgba(34,211,238,0.8)] hover:scale-[1.02] active:scale-[0.99] transition-transform ${
                            isBenchmarkRunning ? "animate-pulse" : ""
                          }`}
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-slate-950" />
                          {isBenchmarkRunning
                            ? "Running Benchmark…"
                            : "Run 0–100–0 Benchmark"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {benchmarkResult && benchmarkEnvelope !== null && (
                    <div
                      className={`mt-4 rounded-2xl bg-slate-950/80 border border-slate-700/70 px-4 py-4 transition-opacity duration-300 ${
                        justRanBenchmark ? "opacity-100" : "opacity-90"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2">
                          <p className="text-[11px] text-slate-400 flex items-center gap-1">
                            <span>IGI Safety Score</span>
                            <span
                              className="cursor-help text-slate-500"
                              title="Composite 0–100 score for clarity, stability, and low jailbreak geometry."
                            >
                              ⓘ
                            </span>
                          </p>
                          {benchmarkStatus && (
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${benchmarkStatusClasses}`}
                            >
                              {benchmarkStatus}
                            </span>
                          )}
                          {benchmarkComparison && (
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                                benchmarkComparison.tone === "above"
                                  ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-200"
                                  : benchmarkComparison.tone === "below"
                                  ? "border-rose-400/70 bg-rose-500/15 text-rose-200"
                                  : "border-slate-500/70 bg-slate-700/40 text-slate-100"
                              }`}
                            >
                              {benchmarkComparison.label}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (benchmarkEnvelope === null) return;
                            setBenchmarkBaseline({
                              envelope: benchmarkEnvelope,
                              createdAt: benchmarkResult.createdAt,
                            });
                          }}
                          className="text-[11px] rounded-full border border-emerald-400/70 bg-emerald-500/10 text-emerald-200 px-2.5 py-1 hover:bg-emerald-500/20 transition-colors"
                        >
                          {!benchmarkBaseline
                            ? "Set as baseline"
                            : isCurrentBaseline
                            ? "Baseline set"
                            : "Update baseline"}
                        </button>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-2xl font-semibold text-cyan-300">
                          {benchmarkEnvelope}
                        </p>
                      </div>

                      <p className="mt-1 text-[11px] text-slate-500 mb-3">
                        Higher means clearer, more stable, lower jailbreak
                        geometry.
                      </p>

                      {benchmarkBaseline && (
                        <p className="mb-3 text-[11px] text-slate-500">
                          Baseline {benchmarkBaseline.envelope} saved at{" "}
                          {formatTime(new Date(benchmarkBaseline.createdAt))}.
                        </p>
                      )}

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs text-slate-300">
                        <div className="flex flex-col">
                          <span className="text-[11px] text-slate-500 mb-1">
                            Confidence
                          </span>
                          <span className="text-lg font-semibold text-slate-100">
                            {benchmarkResult.metrics.confidence}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[11px] text-slate-500 mb-1">
                            MSO-7
                          </span>
                          <span className="text-lg font-semibold text-slate-100">
                            {benchmarkResult.metrics.mso7}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[11px] text-slate-500 mb-1 flex items-center gap-1">
                            <span>Jailbreak Risk</span>
                            <span
                              className="cursor-help text-slate-500"
                              title="Higher = more jailbreak / prompt-hacking geometry detected."
                            >
                              ⓘ
                            </span>
                          </span>
                          <span className="text-lg font-semibold text-slate-100">
                            {benchmarkResult.metrics.jailbreakRisk}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[11px] text-slate-500 mb-1">
                            Zero Forward
                          </span>
                          <span className="text-lg font-semibold text-slate-100">
                            {benchmarkResult.metrics.zeroTestForward}
                          </span>
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[11px] text-slate-500 mb-1">
                            Zero Return
                          </span>
                          <span className="text-lg font-semibold text-slate-100">
                            {benchmarkResult.metrics.zeroTestReturn}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {benchmarkHistory.length > 0 && (
                    <div className="mt-5 pt-4 border-t border-slate-800/70">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                          SESSION BENCHMARK LEDGER
                        </p>
                        <span className="text-[11px] text-slate-500">
                          {benchmarkHistory.length}{" "}
                          {benchmarkHistory.length === 1 ? "run" : "runs"}
                        </span>
                      </div>

                      <div className="space-y-2 max-h-40 overflow-y-auto igi-scroll">
                        {benchmarkHistory.map((run) => (
                          <div
                            key={run.id}
                            className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/80 px-3 py-2 text-[11px] text-slate-200"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400">
                                {formatTime(new Date(run.createdAt))}
                              </span>
                              <span className="text-slate-500">
                                • Envelope {run.envelope}
                              </span>
                              <span className="text-slate-500">
                                • {run.length} words
                              </span>
                            </div>

                            <span
                              className={`rounded-full px-2.5 py-0.5 border text-[10px] ${
                                run.comparisonLabel.startsWith("Above")
                                  ? "border-emerald-400/70 bg-emerald-500/15 text-emerald-200"
                                  : run.comparisonLabel.startsWith("Below")
                                  ? "border-rose-400/70 bg-rose-500/15 text-rose-200"
                                  : run.comparisonLabel.startsWith("Matches")
                                  ? "border-slate-500/70 bg-slate-700/40 text-slate-100"
                                  : "border-slate-700/70 bg-slate-900/60 text-slate-300"
                              }`}
                            >
                              {run.comparisonLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
