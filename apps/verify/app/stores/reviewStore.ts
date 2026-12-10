import { create } from "zustand";
import type { Occurrence } from "@/engine/config/types";

function scrollToOccurrence(id: string) {
  const el = document.querySelector(`[data-occurrence-id="${id}"]`);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
}

export interface ReviewStoreState {
  selectedOccurrenceId: string | null;
  occurrenceMap: Map<string, Occurrence>;
  occurrenceOrder: string[]; // sorted by start offset ascending
  occurrenceIndexMap: Map<string, number>;

  setSelectedOccurrenceId: (id: string | null) => void;
  selectNext: () => void;
  selectPrevious: () => void;
  populate: (reasons: Array<{ occurrences?: Occurrence[] }>) => void;
  reset: () => void;
}

export const useReviewStore = create<ReviewStoreState>((set, get) => ({
  selectedOccurrenceId: null,
  occurrenceMap: new Map(),
  occurrenceOrder: [],
  occurrenceIndexMap: new Map(),

  setSelectedOccurrenceId: (id) => {
    set({ selectedOccurrenceId: id });
    if (id) setTimeout(() => scrollToOccurrence(id), 50);
  },

  selectNext: () => {
    const { selectedOccurrenceId, occurrenceOrder, occurrenceIndexMap } = get();
    if (!selectedOccurrenceId || occurrenceOrder.length === 0) return;
    const idx = occurrenceIndexMap.get(selectedOccurrenceId) ?? -1;
    const next = Math.min(idx + 1, occurrenceOrder.length - 1);
    const nextId = occurrenceOrder[next];
    set({ selectedOccurrenceId: nextId });
    setTimeout(() => scrollToOccurrence(nextId), 50);
  },

  selectPrevious: () => {
    const { selectedOccurrenceId, occurrenceOrder, occurrenceIndexMap } = get();
    if (!selectedOccurrenceId || occurrenceOrder.length === 0) return;
    const idx = occurrenceIndexMap.get(selectedOccurrenceId) ?? 0;
    const prev = Math.max(idx - 1, 0);
    const prevId = occurrenceOrder[prev];
    set({ selectedOccurrenceId: prevId });
    setTimeout(() => scrollToOccurrence(prevId), 50);
  },

  populate: (reasons) => {
    const occurrenceMap = new Map<string, Occurrence>();
    const allOccs: Occurrence[] = [];

    for (const r of reasons) {
      if (!r.occurrences) continue;
      for (const occ of r.occurrences) {
        if (!occurrenceMap.has(occ.id)) {
          occurrenceMap.set(occ.id, occ);
          allOccs.push(occ);
        }
      }
    }

    // Sort by start offset ascending
    allOccs.sort((a, b) => a.start - b.start);
    const occurrenceOrder = allOccs.map((o) => o.id);
    const occurrenceIndexMap = new Map<string, number>();
    occurrenceOrder.forEach((id, i) => occurrenceIndexMap.set(id, i));

    set({ occurrenceMap, occurrenceOrder, occurrenceIndexMap, selectedOccurrenceId: null });
  },

  reset: () => {
    set({
      selectedOccurrenceId: null,
      occurrenceMap: new Map(),
      occurrenceOrder: [],
      occurrenceIndexMap: new Map(),
    });
  },
}));
