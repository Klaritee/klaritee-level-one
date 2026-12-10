// @ts-nocheck
"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import type { ExecutiveConsumerViewModel } from "@/app/lib/consumer/executiveViewModel";
import ScoreHeader from "../ScoreHeader";

interface OverviewTabProps {
  result: ExecEvaluation;
  compositeScore: number;
  lens: "EXEC" | "COMPLIANCE" | "CONTRACT";
  verdictHeaderRef: React.RefObject<HTMLDivElement | null>;
  onSeverityClick: () => void;
  executiveView?: ExecutiveConsumerViewModel | null;
}

export default function OverviewTab({ result, compositeScore, lens, verdictHeaderRef, onSeverityClick, executiveView }: OverviewTabProps) {
  // Prefer calibrated scores from executiveView when available
  const scores = executiveView
    ? {
        structural_integrity: executiveView.summary.structural,
        evidence_support: executiveView.summary.evidence,
        exposure_risk: executiveView.summary.exposure,
      }
    : result?.scores ?? { structural_integrity: 0, evidence_support: 0, exposure_risk: 0 };

  // Build a result-like object that ScoreHeader can consume with calibrated scores
  const effectiveResult = executiveView
    ? { ...result, scores }
    : result;

  return (
    <ScoreHeader
      result={effectiveResult}
      compositeScore={compositeScore}
      lens={lens}
      verdictHeaderRef={verdictHeaderRef}
      onSeverityClick={onSeverityClick}
    />
  );
}
