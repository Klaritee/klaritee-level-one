// @ts-nocheck
"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import { darkColors, type ThemeColors } from "@/lib/ui/theme";
import {
  ExtractabilityPanel,
} from "../ResultCards";
import {
  NamedClaimTable,
  DecisionSupportMapSection,
  InternalEvidenceRegister,
} from "../EvalComponents";

let colors: ThemeColors = darkColors;
export function setColors(c: ThemeColors) { colors = c; }

interface EvidenceTabProps {
  result: ExecEvaluation;
}

export default function EvidenceTab({ result }: EvidenceTabProps) {
  return (
    <div suppressHydrationWarning style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Extractability Assessment — FIRST */}
      {result.extractions?.extractability && (
        <ExtractabilityPanel extractability={result.extractions.extractability} />
      )}

      {/* Named Claim Extraction Table — SECOND */}
      {Array.isArray(result.extractions?.namedClaims) && result.extractions.namedClaims.length > 0 && (
        <NamedClaimTable claims={result.extractions.namedClaims} />
      )}

      {/* Decision Support Map */}
      {Array.isArray(result.links?.decisionSupportMap) && result.links.decisionSupportMap.length > 0 && (
        <DecisionSupportMapSection links={result.links.decisionSupportMap} />
      )}

      {/* Internal Evidence Register */}
      {Array.isArray(result.extractions?.internalEvidence) && result.extractions.internalEvidence.length > 0 && (
        <InternalEvidenceRegister claims={result.extractions.internalEvidence} />
      )}

      {/* Empty state if no extractions */}
      {(!result.extractions?.namedClaims?.length && !result.extractions?.internalEvidence?.length && !result.links?.decisionSupportMap?.length && !result.extractions?.extractability) && (
        <div style={{ padding: 40, textAlign: "center", color: colors.textDim, backgroundColor: colors.cardBg, borderRadius: 12, border: `1px solid ${colors.border}` }}>
          No extraction data available for this document.
        </div>
      )}
    </div>
  );
}
