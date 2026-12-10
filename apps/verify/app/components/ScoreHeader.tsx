// @ts-nocheck
"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import { ScoreCard } from "./ResultCards";
import { generateScoreBullets } from "../lib/evaluationState";

interface ScoreHeaderProps {
  result: ExecEvaluation;
  compositeScore: number;
  lens: "EXEC" | "COMPLIANCE" | "CONTRACT";
  verdictHeaderRef: React.RefObject<HTMLDivElement>;
  onSeverityClick: () => void;
}

export default function ScoreHeader({ result, compositeScore, lens, verdictHeaderRef, onSeverityClick }: ScoreHeaderProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div className="score-grid">
        <ScoreCard label="Structural" value={result.scores.structural_integrity} bullets={generateScoreBullets(result.reasons, "structural", lens)} />
        <ScoreCard label="Evidence" value={result.scores.evidence_support} bullets={generateScoreBullets(result.reasons, "evidence", lens)} />
        <ScoreCard label="Exposure" value={result.scores.exposure_risk} bullets={generateScoreBullets(result.reasons, "exposure", lens)} isExposure />
      </div>
    </div>
  );
}
