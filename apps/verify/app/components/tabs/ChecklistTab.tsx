// @ts-nocheck
"use client";

import React from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import { lightColors, type ThemeColors } from "@/lib/ui/theme";
import DiligenceChecklist from "../DiligenceChecklist";
import { ActionsNextSteps } from "../EvalComponents";

let colors: ThemeColors = lightColors;
export function setColors(c: ThemeColors) { colors = c; }

interface ChecklistTabProps {
  result: ExecEvaluation;
  documentType: string;
  theme: "dark" | "light";
  checklistAllChecked: boolean;
  setChecklistAllChecked: (v: boolean) => void;
  actionsChecked: Set<number>;
  setActionsChecked: React.Dispatch<React.SetStateAction<Set<number>>>;
  allActionsChecked: boolean;
  actionStepCount: number;
}

export default function ChecklistTab({
  result,
  documentType,
  theme,
  checklistAllChecked,
  setChecklistAllChecked,
  actionsChecked,
  setActionsChecked,
  allActionsChecked,
  actionStepCount,
}: ChecklistTabProps) {
  return (
    <div suppressHydrationWarning style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {result?.checklist && result.checklist.length > 0 && (
        <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: -16 }}>
          <button onClick={() => setChecklistAllChecked(!checklistAllChecked)} style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${checklistAllChecked ? colors.pass.border : colors.border}`, backgroundColor: checklistAllChecked ? colors.pass.bg : "transparent", color: checklistAllChecked ? colors.pass.text : colors.textDim, fontSize: 10, cursor: "pointer" }}>
            {checklistAllChecked ? "✓ All Checked" : "Check All"}
          </button>
        </div>
      )}
      {result?.checklist && result.checklist.length > 0 && (
        <DiligenceChecklist
          checklist={result.checklist}
          documentType={documentType}
          defaultExpanded={true}
          theme={theme}
        />
      )}
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: -16 }}>
        <button onClick={() => { if (allActionsChecked) { setActionsChecked(new Set()); } else { const all = new Set<number>(); for (let i = 0; i < actionStepCount; i++) all.add(i); setActionsChecked(all); } }} style={{ padding: "4px 10px", borderRadius: 4, border: `1px solid ${allActionsChecked ? colors.pass.border : colors.border}`, backgroundColor: allActionsChecked ? colors.pass.bg : "transparent", color: allActionsChecked ? colors.pass.text : colors.textDim, fontSize: 10, cursor: "pointer" }}>
          {allActionsChecked ? "✓ All Checked" : "Check All"}
        </button>
      </div>
      <ActionsNextSteps reasons={result.reasons} verdict={result.verdict} checkedSet={actionsChecked} onToggle={(idx) => { setActionsChecked(prev => { const next = new Set(prev); if (next.has(idx)) next.delete(idx); else next.add(idx); return next; }); }} />
    </div>
  );
}