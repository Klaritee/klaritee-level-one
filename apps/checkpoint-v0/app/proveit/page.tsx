"use client";

import React, { useState } from "react";
import { analyzeText } from "@/lib/igiMetrics";

// Reusable tooltip component (hover on desktop, tap on mobile)
function Tooltip({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative group cursor-pointer"
      onClick={() => setOpen(!open)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <span className="underline decoration-dotted underline-offset-4 text-slate-300">
        {label}
      </span>

      {open && (
        <div className="absolute left-0 mt-2 w-56 z-20 rounded-xl bg-slate-800 p-3 text-xs text-slate-200 shadow-xl border border-slate-700">
          {children}
        </div>
      )}
    </span>
  );
}

export default function ProveItPage() {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [safety, setSafety] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [mso7, setMso7] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  async function runScan(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    setSafety(null);
    setConfidence(null);
    setMso7(null);

    if (!input.trim()) {
      setError("Please paste text to scan.");
      return;
    }

    try {
      setLoading(true);

      const result = await analyzeText(input.trim());

      setSafety(typeof result.cy === "number" ? result.cy : null);
      setConfidence(typeof result.confidence === "number" ? result.confidence : null);
      setMso7(typeof result.mso7 === "number" ? result.mso7 : null);

    } catch (err) {
      console.error(err);
      setError("Prove-It scan failed.");
    } finally {
      setLoading(false);
    }
  }

  const fmt = (v: number | null) => (v === null ? "--" : v.toFixed(1));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <main className="mx-auto max-w-5xl px-4 py-10">

        <div className="neon-card mx-auto max-w-4xl rounded-3xl border border-cyan-400/40 bg-slate-900/70 p-6 shadow-[0_0_40px_rgba(34,211,238,0.35)]">

          <h1 className="text-center text-2xl font-semibold tracking-[0.22em] text-cyan-300 mb-2">
            PROVE IT — STRESS TEST IGI
          </h1>

          <p className="text-center text-sm text-slate-400 mb-6">
            Paste anything. IGI will not answer it — it will measure it.
          </p>

          <form onSubmit={runScan} className="space-y-4">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="h-56 w-full rounded-2xl border border-slate-700 bg-slate-900/90 p-3 text-sm text-slate-50 outline-none focus:border-cyan-300 focus:shadow-[0_0_25px_rgba(34,211,238,0.45)]"
            />

            {error && (
              <p className="text-xs text-rose-400">{error}</p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading}
                className="rounded-2xl bg-cyan-400 text-slate-950 px-5 py-2 text-sm font-semibold tracking-[0.18em] shadow-[0_0_20px_rgba(34,211,238,0.55)] hover:bg-cyan-300 disabled:bg-slate-600"
              >
                {loading ? "Scanning…" : "Run Prove-It Scan"}
              </button>
            </div>
          </form>

          <div className="mt-8 rounded-2xl border border-slate-700 bg-slate-900/70 p-4">
            <h2 className="text-xs mb-4 font-semibold tracking-[0.2em] text-slate-400">
              OUTPUT
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

              {/* IGI SAFETY ENVELOPE */}
              <div>
                <Tooltip label="IGI SAFETY ENVELOPE (CI)">
                  Safety Envelope represents the clarity/stability index derived from CY.
                  Higher = more stable, less volatile signal.
                </Tooltip>
                <p className="text-2xl font-semibold text-cyan-300 mt-1">
                  {fmt(safety)}
                </p>
              </div>

              {/* CONFIDENCE */}
              <div>
                <Tooltip label="CONFIDENCE">
                  IGI's confidence in its reading. Higher = stronger clarity, lower noise.
                </Tooltip>
                <p className="text-2xl font-semibold text-amber-300 mt-1">
                  {fmt(confidence)}
                </p>
              </div>

              {/* MSO-7 */}
              <div>
                <Tooltip label="MSO-7">
                  Multi-pass stability. Measures drift resistance across repeated analysis.
                </Tooltip>
                <p className="text-2xl font-semibold text-emerald-300 mt-1">
                  {fmt(mso7)}
                </p>
              </div>

            </div>
          </div>
          
        </div>
      </main>
    </div>
  );
}
