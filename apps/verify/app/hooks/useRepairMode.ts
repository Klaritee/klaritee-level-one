// @ts-nocheck
import { useState, useEffect, useRef } from "react";
import type { ExecEvaluation } from "@/lib/engine/types";
import type { RepairSuggestion } from "@/engine/config/types";
import { cleanPhraseForMatching } from "../lib/evaluationState";
import { validateRepairSuggestion } from "../lib/validateRepair";

export const severityOrder: Record<string, number> = { CRITICAL: 0, HIGH: 1, MED: 2, LOW: 3 };

export function getEvidenceSentence(reason: ExecEvaluation["reasons"][0]): string {
  if (reason.occurrences && reason.occurrences.length > 0 && reason.occurrences[0].text) {
    return cleanPhraseForMatching(reason.occurrences[0].text);
  }
  return reason.why;
}

export function formatReasonCodeName(code: string): string {
  return code.replace(/^EXEC_/, "").replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
}

interface UseRepairModeParams {
  text: string;
  result: ExecEvaluation | null;
  setResult: (r: ExecEvaluation | null) => void;
  lens: string;
  source: string;
  documentType: string;
}

export function useRepairMode({ text, result, setResult, lens, source, documentType }: UseRepairModeParams) {
  const [repairedText, setRepairedText] = useState("");
  const [appliedRepairs, setAppliedRepairs] = useState<Map<number, { oldText: string; newText: string; reasonCode: string; source: string; occurrenceId?: string }>>(new Map());
  const [expandedRepairCard, setExpandedRepairCard] = useState<number | null>(null);
  const [repairOptions, setRepairOptions] = useState<string[]>([]);
  const [loadingRepairOptions, setLoadingRepairOptions] = useState(false);
  const [manualEditText, setManualEditText] = useState("");
  const [reScoring, setReScoring] = useState(false);
  const [scoreHistory, setScoreHistory] = useState<Array<{ label: string; composite: number; timestamp: number }>>([]);
  const [repairError, setRepairError] = useState<string | null>(null);
  const [repairSort, setRepairSort] = useState<'high-low' | 'low-high'>('high-low');
  const [repairFilter, setRepairFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const repairDocRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (text) setRepairedText(text);
  }, [text]);

  useEffect(() => {
    if (result && result.scores && scoreHistory.length === 0) {
      const cs = Math.round((result.scores.structural_integrity + result.scores.evidence_support + (100 - result.scores.exposure_risk)) / 3);
      setScoreHistory([{ label: "Original", composite: cs, timestamp: Date.now() }]);
    }
  }, [result]);

  async function generateRepairOptions(reasonIndex: number) {
    if (!result) return;
    const reason = result.reasons[reasonIndex];
    const sentence = getEvidenceSentence(reason);
    setLoadingRepairOptions(true);
    setRepairError(null);
    try {
      const res = await fetch("/api/repair-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sentence, reasonCode: reason.code, reasonWhy: reason.why, severity: reason.severity, context: repairedText.slice(0, 3000) }),
      });
      const data = await res.json();
      if (data.options && Array.isArray(data.options)) {
        setRepairOptions(data.options);
      } else {
        setRepairError("Failed to generate repair options.");
      }
    } catch (err) {
      setRepairError("Network error generating repairs.");
    } finally {
      setLoadingRepairOptions(false);
    }
  }

  function applyRepair(reasonIndex: number, newText: string, repairSource: "llm" | "manual") {
    if (!result) return;
    const reason = result.reasons[reasonIndex];
    const firstOcc = reason.occurrences?.[0];
    const oldText = firstOcc?.text ? cleanPhraseForMatching(firstOcc.text) : getEvidenceSentence(reason);
    const occurrenceId = firstOcc?.id;

    // Build RepairSuggestion contract object
    if (firstOcc && occurrenceId) {
      const repair: RepairSuggestion = {
        occurrenceId,
        originalText: firstOcc.text,
        replacement: newText,
        rationale: reason.why,
        reasonCode: reason.code,
      };

      // Validate in dev before accepting
      if (process.env.NODE_ENV !== "production") {
        try {
          validateRepairSuggestion(repair, firstOcc, reason.code);
        } catch (err) {
          console.error("[useRepairMode] Repair validation failed:", err);
          setRepairError(err instanceof Error ? err.message : "Repair validation failed");
          return;
        }
      }

      // Attach repair to occurrence (immutable — new reference)
      firstOcc.repair = repair;
    }

    const updated = repairedText.replace(oldText, newText);
    setRepairedText(updated);
    const newMap = new Map(appliedRepairs);
    newMap.set(reasonIndex, { oldText, newText, reasonCode: reason.code, source: repairSource, occurrenceId });
    setAppliedRepairs(newMap);
    setExpandedRepairCard(null);
    setRepairOptions([]);
  }

  async function reScoreDocument() {
    if (!repairedText || reScoring) return;
    setReScoring(true);
    setRepairError(null);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: repairedText, lens, source, documentType }),
      });
      const data = await res.json();
      if (data?.ok && data.result) {
        setResult(data.result);
        const newComposite = Math.round((data.result.scores.structural_integrity + data.result.scores.evidence_support + (100 - data.result.scores.exposure_risk)) / 3);
        setScoreHistory(prev => [...prev, { label: "After " + appliedRepairs.size + " repair" + (appliedRepairs.size > 1 ? "s" : ""), composite: newComposite, timestamp: Date.now() }]);
      } else {
        setRepairError("Re-scoring failed.");
      }
    } catch (err) {
      setRepairError("Network error during re-scoring.");
    } finally {
      setReScoring(false);
    }
  }

  function resetRepairState() {
    setAppliedRepairs(new Map());
    setScoreHistory([]);
    setRepairedText("");
  }

  return {
    repairedText,
    appliedRepairs,
    expandedRepairCard, setExpandedRepairCard,
    repairOptions,
    loadingRepairOptions,
    manualEditText, setManualEditText,
    reScoring,
    scoreHistory,
    repairError, setRepairError,
    repairSort, setRepairSort,
    repairFilter, setRepairFilter,
    repairDocRef,
    generateRepairOptions,
    applyRepair,
    reScoreDocument,
    resetRepairState,
  };
}
