"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import { generateVerdictSentence } from "../lib/evaluationState";

const T = {
  card: "#ffffff",
  border: "#e4dfd5",
  text: "#1a1814",
  textMuted: "#6b6560",
  green: "#2d6a4f",
  greenBg: "#e8f5ee",
  amber: "#b5722a",
  amberBg: "#fdf3e7",
  red: "#9b2335",
  redBg: "#fbeaec",
  line: "#d7d1c7",
} as const;

function scoreColor(label: "structural" | "evidence" | "exposure", value: number) {
  if (label === "exposure") return value <= 30 ? T.green : value <= 60 ? T.amber : T.red;
  return value >= 70 ? T.green : value >= 40 ? T.amber : T.red;
}

function verdictStyle(v: ExecEvaluation["verdict"]) {
  if (v === "PASS") return { color: T.green, bg: T.greenBg, label: "Stability Pass" };
  if (v === "WARN") return { color: T.amber, bg: T.amberBg, label: "Review Recommended" };
  return { color: T.red, bg: T.redBg, label: "Stability Warning" };
}

export default function VerifyVerdictHero({
  result,
  compositeScore,
}: {
  result: ExecEvaluation;
  compositeScore: number;
}) {
  const sentence = generateVerdictSentence(result.reasons, result.verdict);
  const v = verdictStyle(result.verdict);

  const supportCopy =
    result.verdict === "PASS"
      ? "The document is well-structured and largely defensible. A few areas use language that could be challenged or quoted out of context — these are flagged below with suggested fixes. No critical issues were found."
      : result.verdict === "WARN"
      ? "The document is directionally sound but includes language that may be challenged or selectively quoted. Review flagged sections before external distribution."
      : "The document contains high-risk structural issues that should be corrected before distribution.";

  const scores = [
    { key: "structural" as const, label: "STRUCTURAL", value: result.scores.structural_integrity },
    { key: "evidence" as const, label: "EVIDENCE", value: result.scores.evidence_support },
    { key: "exposure" as const, label: "EXPOSURE", value: result.scores.exposure_risk },
  ];

  const ring = 2 * Math.PI * 30;
  const progress = Math.max(0, Math.min(1, compositeScore / 100));
  const dash = ring * (1 - progress);

  return (
    <section
      style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: 18,
        padding: "24px 28px",
        marginBottom: 18,
        display: "grid",
        gridTemplateColumns: "1.7fr 1fr",
        gap: 22,
      }}
    >
      <div>
        <p
          style={{
            margin: 0,
            fontSize: 26,
            lineHeight: 1.25,
            color: T.text,
            fontFamily: "Cormorant Garamond, serif",
            fontStyle: "italic",
            maxWidth: 760,
          }}
        >
          {sentence}
        </p>

        <p
          style={{
            margin: "10px 0 0 0",
            fontSize: 16,
            lineHeight: 1.5,
            color: T.textMuted,
            maxWidth: 820,
          }}
        >
          {supportCopy}
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "100px 1fr", gap: 14, alignItems: "center" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <svg width="80" height="80" viewBox="0 0 82 82" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="41" cy="41" r="30" fill="none" stroke="#e7e1d8" strokeWidth="7" />
            <circle
              cx="41"
              cy="41"
              r="30"
              fill="none"
              stroke={T.green}
              strokeWidth="7"
              strokeDasharray={ring}
              strokeDashoffset={dash}
              strokeLinecap="round"
            />
          </svg>
          <div style={{ marginTop: -58, textAlign: "center", pointerEvents: "none" }}>
            <div
              style={{
                fontSize: 18,
                color: T.text,
                fontFamily: "Cormorant Garamond, serif",
                lineHeight: 1.05,
              }}
            >
              {compositeScore}
            </div>
            <div style={{ fontSize: 10, letterSpacing: ".08em", color: T.textMuted }}>SCORE</div>
          </div>
          <span
            style={{
              fontSize: 14,
              color: v.color,
              background: v.bg,
              borderRadius: 999,
              padding: "4px 10px",
              fontWeight: 600,
            }}
          >
            ✓ {v.label}
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {scores.map((s) => {
            const c = scoreColor(s.key, s.value);
            return (
              <div key={s.key} style={{ display: "grid", gridTemplateColumns: "92px 30px 1fr", gap: 10, alignItems: "center" }}>
                <div style={{ fontSize: 12, letterSpacing: ".08em", color: T.textMuted, fontWeight: 600 }}>{s.label}</div>
                <div style={{ fontSize: 19, color: T.text, textAlign: "right", fontFamily: "Cormorant Garamond, serif" }}>
                  {s.value}
                </div>
                <div style={{ height: 2, background: T.line, position: "relative", borderRadius: 2 }}>
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${Math.max(8, s.value)}%`,
                      background: c,
                      borderRadius: 2,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}