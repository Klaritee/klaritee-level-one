// lib/CurvatureChart.tsx
"use client";

import { useMemo, useState } from "react";
import type { CurvaturePoint } from "./curvatureSeries";

type CurvatureChartProps = {
  series: CurvaturePoint[];
};

type LineKey = "clarity" | "coherence" | "resonance";

const lineMeta: Record<LineKey, { label: string; color: string }> = {
  clarity: { label: "Clarity", color: "rgb(34,211,238)" }, // cyan-400
  coherence: { label: "Coherence", color: "rgb(251,191,36)" }, // amber-400
  resonance: { label: "Resonance", color: "rgb(168,85,247)" }, // purple-500
};

export default function CurvatureChart({ series }: CurvatureChartProps) {
  const [active, setActive] = useState<Record<LineKey, boolean>>({
    clarity: true,
    coherence: true,
    resonance: true,
  });

  const { maxY, paths } = useMemo(() => {
    if (!series.length) {
      return {
        maxY: 100,
        paths: { clarity: "", coherence: "", resonance: "" },
      };
    }

    let max = 0;
    for (const p of series) {
      max = Math.max(max, p.clarity, p.coherence, p.resonance);
    }
    if (max <= 0) max = 100;

    const width = 520;
    const height = 180;
    const paddingX = 20;
    const paddingY = 10;
    const chartWidth = width - paddingX * 2;
    const chartHeight = height - paddingY * 2;

    const buildPath = (key: LineKey) => {
      if (!series.length) return "";

      const lastIndex = series.length - 1;

      return series
        .map((p, idx) => {
          // If a point has an explicit 0–100 position, use it.
          // Otherwise, space points evenly across the chart.
          const position =
            typeof p.position === "number"
              ? p.position
              : lastIndex === 0
              ? 0
              : (idx / lastIndex) * 100;

          const x = paddingX + (chartWidth * position) / 100;

          const value =
            key === "clarity"
              ? p.clarity
              : key === "coherence"
              ? p.coherence
              : p.resonance;

          const y =
            paddingY +
            chartHeight -
            (Math.max(0, value) / max) * chartHeight;

          return `${idx === 0 ? "M" : "L"} ${x} ${y}`;
        })
        .join(" ");
    };

    return {
      maxY: max,
      paths: {
        clarity: buildPath("clarity"),
        coherence: buildPath("coherence"),
        resonance: buildPath("resonance"),
      },
    };
  }, [series]);

  const toggle = (key: LineKey) => {
    setActive((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="rounded-3xl bg-slate-950/90 border border-slate-700/40 shadow-[0_0_40px_rgba(15,23,42,0.9)] p-4 sm:p-5 lg:p-6">
      <div className="flex items-center justify-between mb-4 gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
            Curvature Over Message
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Trajectory of clarity, coherence, and resonance from start to finish.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 justify-end">
          {(Object.keys(lineMeta) as LineKey[]).map((key) => {
            const meta = lineMeta[key];
            const activeClass = active[key]
              ? "bg-slate-800 text-slate-100 border-slate-500"
              : "bg-slate-900 text-slate-500 border-slate-700";
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggle(key)}
                className={`px-3 py-1.5 rounded-full text-[11px] border ${activeClass}`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-48 w-full">
        <svg viewBox="0 0 520 180" className="w-full h-full">
          {/* Grid lines */}
          {[0, 25, 50, 75, 100].map((pct) => {
            const y = 170 - (pct / 100) * 160;
            return (
              <g key={pct}>
                <line
                  x1={20}
                  x2={500}
                  y1={y}
                  y2={y}
                  stroke="rgba(148,163,184,0.25)"
                  strokeWidth={1}
                  strokeDasharray="2 4"
                />
                <text
                  x={10}
                  y={y + 4}
                  fontSize="9"
                  fill="rgba(148,163,184,0.75)"
                >
                  {pct}
                </text>
              </g>
            );
          })}

          {/* Lines */}
          {(Object.keys(lineMeta) as LineKey[]).map((key) => {
            if (!active[key] || !paths[key]) return null;
            const meta = lineMeta[key];
            return (
              <path
                key={key}
                d={paths[key]}
                fill="none"
                stroke={meta.color}
                strokeWidth={2.5}
                strokeLinecap="round"
              />
            );
          })}
        </svg>
      </div>

      <div className="flex justify-between text-[11px] text-slate-500 mt-2">
        <span>Message start</span>
        <span>Message end</span>
      </div>
    </div>
  );
}
