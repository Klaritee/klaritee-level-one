// @ts-nocheck
import type { ExecEvaluation } from "@/lib/engine/types";
import type { CalibratedBoundaryResult } from "@/engine/boundary/types";
import type { ExecutiveConsumerViewModel } from "@/app/lib/consumer/executiveViewModel";
import {
  safeGetCalibratedResult,
  buildExecutiveConsumerViewModel,
} from "@/app/lib/consumer/executiveViewModel";

interface UseEvaluationParams {
  text: string;
  text2: string;
  lens: string;
  source: string;
  documentType: string;
  setLoading: (v: boolean) => void;
  setLoading2: (v: boolean) => void;
  setError: (v: string | null) => void;
  setError2: (v: string | null) => void;
  setResult: (v: ExecEvaluation | null) => void;
  setResult2: (v: ExecEvaluation | null) => void;
  setResultTab: (v: string) => void;
  setActionsChecked: (v: Set<number>) => void;
  setViewMode: (v: string) => void;
  setCalibrated?: (v: CalibratedBoundaryResult | null) => void;
  setCalibrated2?: (v: CalibratedBoundaryResult | null) => void;
  setExecutiveView?: (v: ExecutiveConsumerViewModel | null) => void;
  setExecutiveView2?: (v: ExecutiveConsumerViewModel | null) => void;
}

export function useEvaluation({
  text, text2, lens, source, documentType,
  setLoading, setLoading2, setError, setError2,
  setResult, setResult2, setResultTab, setActionsChecked, setViewMode,
  setCalibrated, setCalibrated2, setExecutiveView, setExecutiveView2,
}: UseEvaluationParams) {

  async function onEvaluate(isSecond = false) {
    const inputText = isSecond ? text2 : text;
    const setLoadingFn = isSecond ? setLoading2 : setLoading;
    const setErrorFn = isSecond ? setError2 : setError;
    const setResultFn = isSecond ? setResult2 : setResult;
    const setCalibratedFn = isSecond ? setCalibrated2 : setCalibrated;
    const setExecutiveViewFn = isSecond ? setExecutiveView2 : setExecutiveView;

    if (!source) {
      setErrorFn("Select a source before evaluating");
      return;
    }
    if (!documentType) {
      setErrorFn("Select a document type before evaluating");
      return;
    }

    setLoadingFn(true);
    setErrorFn(null);
    setResultFn(null);
    setCalibratedFn?.(null);
    setExecutiveViewFn?.(null);
    if (!isSecond) { setResultTab("overview"); setActionsChecked(new Set()); setViewMode("document"); }

    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText, lens, source, documentType }),
      });

      const data: any = await res.json();

      if (!res.ok || !data?.ok) {
        setErrorFn(data?.error ?? "REQUEST_FAILED");
        return;
      }

      // Extract authoritative calibrated boundary result
      const calibratedResult = safeGetCalibratedResult(data);

      // Store calibrated boundary truth
      setCalibratedFn?.(calibratedResult);

      // Build consumer view-model from calibrated truth
      if (calibratedResult) {
        setExecutiveViewFn?.(buildExecutiveConsumerViewModel(calibratedResult));
      }

      // Legacy projection still stored for backward-compat consumers
      setResultFn(data.result as ExecEvaluation);
    } catch (e: any) {
      setErrorFn(String(e?.message ?? e));
    } finally {
      setLoadingFn(false);
    }
  }

  async function onEvaluateBoth() {
    await Promise.all([onEvaluate(false), onEvaluate(true)]);
  }

  return { onEvaluate, onEvaluateBoth };
}
