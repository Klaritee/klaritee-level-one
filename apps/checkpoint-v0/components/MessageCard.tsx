"use client";

import { useState, useMemo } from "react";
import type { IgiMetrics } from "../lib/igiMetrics";
import type { CurvaturePoint } from "../lib/curvatureSeries";

type MessageCardProps = {
  id: number;
  text: string;
  createdAt: string;
  metrics: IgiMetrics;
  curvatureSeries: CurvaturePoint[];
  isSelected: boolean;
  onSelect: () => void;
};

function formatDateTime(value: string) {
  const d = new Date(value);
  const date = d.toLocaleDateString([], {
    month: "2-digit",
    day: "2-digit",
    year: "numeric",
  });
  const time = d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  return { date, time };
}

export default function MessageCard(props: MessageCardProps) {
  const { id, text, createdAt, metrics, isSelected, onSelect } = props;

  const [expanded, setExpanded] = useState(false);

  const { date, time } = useMemo(
    () => formatDateTime(createdAt),
    [createdAt]
  );

  const wordCount = useMemo(
    () => (text.trim() ? text.trim().split(/\s+/).length : 0),
    [text]
  );

  const handleToggleExpand = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    setExpanded((v) => !v);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className={`w-full rounded-3xl border px-5 py-4 mb-3 cursor-pointer transition
        ${isSelected
          ? "border-cyan-400/80 bg-slate-900/90 shadow-[0_0_30px_rgba(34,211,238,0.35)]"
          : "border-slate-700/60 bg-slate-900/40 hover:border-cyan-400/60 hover:bg-slate-900/70"
        }`}
    >
      {/* Top row: avatar + timestamp + words */}
      <div className="flex items-center justify-between mb-3 text-[11px]">
        <div className="flex items-center gap-3">
          <div className="h-7 w-7 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-semibold text-slate-100">
            YOU
          </div>
          <div className="flex flex-col text-slate-400">
            <span>
              {date} · {time}
            </span>
          </div>
        </div>

        <span className="text-slate-400">{wordCount} words</span>
      </div>

      {/* Message text */}
      <div className="text-sm text-slate-200 leading-relaxed">
        <p
          className={
            expanded
              ? ""
              : "max-h-[4.5rem] overflow-hidden text-ellipsis"
          }
        >
          {text}
        </p>

        {wordCount > 60 && (
          <button
            type="button"
            onClick={handleToggleExpand}
            className="mt-2 text-[11px] font-medium text-cyan-300 hover:text-cyan-200"
          >
            {expanded ? "View less" : "View more"}
          </button>
        )}
      </div>

      {/* Bottom row: badges */}
      <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px]">
        <span className="inline-flex items-center rounded-full bg-slate-800/80 px-3 py-1 text-slate-200">
          Manual IGI Scan
        </span>

        <span className="inline-flex items-center rounded-full bg-emerald-500/10 border border-emerald-400/50 px-3 py-1 text-emerald-200">
          CY: {metrics.cy.toFixed(1)}
        </span>
        <span className="inline-flex items-center rounded-full bg-sky-500/10 border border-sky-400/50 px-3 py-1 text-sky-200">
          ILR: {metrics.ilr.toFixed(1)}
        </span>
        <span className="inline-flex items-center rounded-full bg-amber-500/10 border border-amber-400/50 px-3 py-1 text-amber-200">
          CVI: {metrics.cvi.toFixed(1)}
        </span>
      </div>
    </div>
  );
}
