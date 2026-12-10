// @ts-nocheck
import React, { useState, useRef, useCallback } from "react";
import { useReviewStore } from "../stores/reviewStore";

interface UseFindingNavigationParams {
  setShowAnalysis: (v: boolean) => void;
  setHighlightDates: (v: boolean) => void;
}

export function useFindingNavigation({ setShowAnalysis, setHighlightDates }: UseFindingNavigationParams) {
  const [showBackToFindings, setShowBackToFindings] = useState(false);
  const [lastJumpedOccurrenceId, setLastJumpedOccurrenceId] = useState<string | null>(null);
  const textPreviewRef = useRef<HTMLDivElement>(null);
  const actionBucketsRef = useRef<HTMLDivElement>(null);

  const handleFindingClick = useCallback((occurrenceId: string) => {
    setShowAnalysis(true);
    setHighlightDates(false);
    setShowBackToFindings(true);
    setLastJumpedOccurrenceId(occurrenceId);

    // Use the store to select and scroll to the occurrence
    useReviewStore.getState().setSelectedOccurrenceId(occurrenceId);
  }, []);

  const handleBackToFindings = useCallback(() => {
    setShowBackToFindings(false);
    if (lastJumpedOccurrenceId && actionBucketsRef.current) {
      const card = actionBucketsRef.current.querySelector(`[data-finding-occurrence="${lastJumpedOccurrenceId}"]`);
      if (card) {
        (card as HTMLElement).scrollIntoView({ behavior: "smooth", block: "center" });
        (card as HTMLElement).style.outline = "2px solid rgba(96, 165, 250, 0.6)";
        setTimeout(() => { (card as HTMLElement).style.outline = "none"; }, 2000);
        return;
      }
    }
    if (actionBucketsRef.current) {
      actionBucketsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [lastJumpedOccurrenceId]);

  return {
    highlightedEvidence: null, // kept for backward compat with any consumers
    showBackToFindings,
    textPreviewRef,
    actionBucketsRef,
    handleFindingClick,
    handleBackToFindings,
  };
}
