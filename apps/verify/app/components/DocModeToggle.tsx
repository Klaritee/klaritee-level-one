// @ts-nocheck
"use client";

import React from "react";

interface DocModeToggleProps {
  mode: "document" | "analysis";
  onChange: (mode: "document" | "analysis") => void;
  colors: any;
  onReEvaluate?: () => void;
  showReEvaluate?: boolean;
}

export default function DocModeToggle({ mode, onChange, colors, onReEvaluate, showReEvaluate }: DocModeToggleProps) {
  return (
    <div suppressHydrationWarning style={{
      display: "flex",
      alignItems: "center",
      gap: 4,
      padding: "6px 8px",
      background: colors.borderLight,
      borderRadius: 8,
      width: "fit-content",
    }}>
      {(["document", "analysis"] as const).map((m) => (
        <button
          key={m}
          onClick={() => onChange(m)}
          style={{
            padding: "6px 18px",
            border: "none",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            background: mode === m ? colors.text : "transparent",
            color: mode === m ? (colors.bg || "#fff") : colors.textDim,
            transition: "all 0.15s",
            fontFamily: "inherit",
          }}
        >
          {m === "document" ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: 6 }}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>Document</> : <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: 6 }}><rect x="4" y="14" width="4" height="8"/><rect x="10" y="10" width="4" height="12"/><rect x="16" y="4" width="4" height="18"/></svg>Analysis</>}
        </button>
      ))}
      {showReEvaluate && onReEvaluate && (
        <button
          onClick={onReEvaluate}
          style={{
            padding: "6px 18px",
            border: "none",
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            background: "transparent",
            color: colors.textDim,
            transition: "all 0.15s",
            fontFamily: "inherit",
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: 6 }}><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>Re-Evaluate
        </button>
      )}
    </div>
  );
}