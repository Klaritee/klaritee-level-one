"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";

import {
  buildTermGroups,
  buildTermHighlights,
  highlightKind,
} from "@/src/craneShoree/presentation/buildTermHighlights";
import { contractCategoryLabel } from "@/src/craneShoree/terms/categories";
import type { CraneShoreeTermAnalysisResult } from "@/src/craneShoree/terms/types";
import {
  MobileResultSheet,
  useIsMobileResultView,
} from "@/components/results/MobileResultSheet";
import styles from "./ContractResults.module.css";


type ContractTermGroup = ReturnType<typeof buildTermGroups>[number];

// Selected-term detail body, extracted verbatim so the exact same content (same
// occurrence nav, headings, wording, and order) renders both in the inline card
// dropdown on desktop and in the mobile sheet. Presentation only: it reads the
// same group and reuses the same occurrence-stepping handler. Callers wrap it in
// styles.termDropdown so the shared heading/paragraph styling applies in both
// places. Module-level so its identity is stable across renders.
function ContractTermDetails({
  group,
  activeIndex,
  onStepOccurrence,
  showCategory = false,
}: {
  group: ContractTermGroup;
  activeIndex: number;
  onStepOccurrence: (delta: number) => void;
  showCategory?: boolean;
}) {
  return (
    <>
      {group.occurrenceCount > 1 ? (
        <div className={styles.termNav}>
          <span className={styles.navPosition}>
            {activeIndex + 1} of {group.occurrenceCount}
          </span>
          <div className={styles.navButtons}>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => onStepOccurrence(-1)}
              disabled={activeIndex <= 0}
            >
              Previous
            </button>
            <button
              type="button"
              className={styles.navButton}
              onClick={() => onStepOccurrence(1)}
              disabled={activeIndex >= group.occurrenceCount - 1}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}

      <h3>What it means</h3>
      <p>{group.technicalDefinition}</p>
      <h3>Plain English</h3>
      <p>{group.plainDefinition}</p>
      <h3>Why it matters</h3>
      <p>{group.whyItMatters}</p>
      {showCategory ? (
        <>
          <h3>Category</h3>
          <p>{contractCategoryLabel(group.category)}</p>
        </>
      ) : null}
      {group.inspectNearby.length > 0 ? (
        <>
          <h3>Look nearby for</h3>
          <p>{group.inspectNearby.join(", ")}</p>
        </>
      ) : null}
    </>
  );
}

export default function ContractResults({
  result,
}: {
  result: CraneShoreeTermAnalysisResult;
}) {
  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [activeOccurrenceId, setActiveOccurrenceId] = useState<string | null>(null);
  const [reviewedTermIds, setReviewedTermIds] = useState<Set<string>>(() => new Set());
  const documentPanelRef = useRef<HTMLDivElement>(null);
  const termCardRefs = useRef(new Map<string, HTMLElement>());
  // The per-term control that opens the definition. Used only to return focus
  // when the mobile sheet closes; never read during render.
  const termSelectButtonRefs = useRef(new Map<string, HTMLButtonElement>());
  // The term whose card last opened the sheet, so focus can return there even
  // when closing also cleared the selection.
  const lastSheetTermIdRef = useRef<string | null>(null);
  // Mobile-only chrome. Desktop is untouched: every branch below is gated on
  // isMobile, which is false above the 900px breakpoint.
  const isMobile = useIsMobileResultView();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const groups = useMemo(() => buildTermGroups(result.occurrences), [result.occurrences]);
  const selectedGroup = useMemo(
    () => groups.find((group) => group.termId === selectedTermId) ?? null,
    [groups, selectedTermId],
  );
  const selectedTermIndex = useMemo(
    () => (selectedTermId ? groups.findIndex((group) => group.termId === selectedTermId) : -1),
    [groups, selectedTermId],
  );
  // Named so the header navigation and the mobile navigation read the exact same
  // booleans and can never disagree about their disabled state.
  const hasPreviousTerm = selectedTermIndex > 0;
  const hasNextTerm = selectedTermIndex >= 0 && selectedTermIndex < groups.length - 1;
  const nextTermDisabled = groups.length === 0 || (selectedTermIndex >= 0 && !hasNextTerm);
  const termPositionLabel =
    selectedTermIndex >= 0
      ? `${selectedTermIndex + 1} of ${groups.length}`
      : `0 of ${groups.length}`;

  const activeIndex = useMemo(
    () =>
      selectedGroup
        ? selectedGroup.occurrences.findIndex(
            (occurrence) => occurrence.occurrenceId === activeOccurrenceId,
          )
        : -1,
    [selectedGroup, activeOccurrenceId],
  );

  // Both effects below are suppressed at and below the mobile breakpoint.
  // scrollIntoView scrolls EVERY scrollable ancestor, up to and including the
  // document. Above 900px the result wrapper owns the scroll and the window has
  // nothing to scroll, so these stay internal to the two panels. At and below
  // 900px the panels stack and the window becomes the scroller, so the same two
  // calls would move the page — and, firing in the same commit, would fight each
  // other. On mobile the definition is read in the sheet instead, and the
  // document highlight still updates because the highlight classes are applied
  // during render and do not depend on scrolling.
  useEffect(() => {
    if (isMobile) return;
    if (!activeOccurrenceId) return;
    documentPanelRef.current
      ?.querySelector(`[data-occurrence-id="${activeOccurrenceId}"]`)
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [activeOccurrenceId, isMobile]);

  useEffect(() => {
    if (isMobile) return;
    if (!selectedTermId) return;
    termCardRefs.current
      .get(selectedTermId)
      ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, [selectedTermId, isMobile]);

  const highlights = useMemo(
    () => buildTermHighlights(result.sourceText, result.occurrences),
    [result.sourceText, result.occurrences],
  );

  function selectTerm(termId: string, occurrenceId: string) {
    if (selectedTermId === termId) {
      setSelectedTermId(null);
      setActiveOccurrenceId(null);
      return;
    }
    setSelectedTermId(termId);
    setActiveOccurrenceId(occurrenceId);
  }

  // Mobile wrapper around the existing selectTerm: opens the sheet when a term
  // becomes selected, closes it when the same term is toggled off. It reuses
  // selectTerm's exact toggle semantics and never changes selection behavior, so
  // desktop (where isMobile is false) is byte-for-byte what it was.
  function selectTermFromInteraction(termId: string, occurrenceId: string) {
    const willDeselect = selectedTermId === termId;
    selectTerm(termId, occurrenceId);
    if (!isMobile) return;
    if (!willDeselect) lastSheetTermIdRef.current = termId;
    setIsSheetOpen(!willDeselect);
  }

  // Return focus to the control that opened the sheet, when it is still mounted.
  // Tracked separately from selectedTermId because toggling the open term off
  // clears the selection and closes the sheet in the same interaction, and focus
  // should still land back on the card the reader came from.
  function restoreFocusToSelectedTerm() {
    const termId = lastSheetTermIdRef.current;
    if (!termId) return;
    const button = termSelectButtonRefs.current.get(termId);
    // preventScroll for the same reason as the sheet's own focus call: the card is
    // already where the reader left it, and the default focus scroll would move
    // the page on close.
    if (button?.isConnected) button.focus({ preventScroll: true });
  }

  function goToTerm(index: number) {
    const group = groups[index];
    if (!group) return;
    lastSheetTermIdRef.current = group.termId;
    setSelectedTermId(group.termId);
    setActiveOccurrenceId(group.occurrences[0].occurrenceId);
  }

  function stepOccurrence(delta: number) {
    if (!selectedGroup || activeIndex < 0) return;
    const next = selectedGroup.occurrences[activeIndex + delta];
    if (next) setActiveOccurrenceId(next.occurrenceId);
  }

  function toggleReviewed(termId: string) {
    setReviewedTermIds((current) => {
      const next = new Set(current);
      if (next.has(termId)) next.delete(termId);
      else next.add(termId);
      return next;
    });
  }

  const contractNodes: ReactNode[] = highlights.map((segment, index) => {
    if (segment.occurrenceId === null || segment.termId === null) {
      return <span key={index}>{segment.text}</span>;
    }

    const kind = highlightKind(segment, selectedTermId, activeOccurrenceId);
    const className =
      kind === "active"
        ? styles.selectedEvidence
        : kind === "selected"
          ? styles.termMarkSelected
          : styles.termMark;

    return (
      <mark
        key={segment.occurrenceId}
        className={className}
        data-occurrence-id={segment.occurrenceId}
        onClick={() => selectTermFromInteraction(segment.termId!, segment.occurrenceId!)}
        style={{ cursor: "pointer" }}
      >
        {segment.text}
      </mark>
    );
  });

  return (
    <section className={styles.page} aria-label="Contract results">
      <div className={styles.workspace}>
        <section className={styles.panel} aria-label="Recognized terms">
          <div className={styles.panelHeading}>
            <span>RECOGNIZED</span>
            <div className={styles.recognizedTools}>
              <div className={styles.termNavigation} aria-label="Recognized term navigation">
                <button
                  type="button"
                  className={styles.termNavButton}
                  onClick={() => goToTerm(selectedTermIndex - 1)}
                  disabled={!hasPreviousTerm}
                  aria-label="Previous recognized term"
                >
                  ‹
                </button>
                <button
                  type="button"
                  className={styles.termNavButton}
                  onClick={() => goToTerm(selectedTermIndex === -1 ? 0 : selectedTermIndex + 1)}
                  disabled={nextTermDisabled}
                  aria-label="Next recognized term"
                >
                  ›
                </button>
              </div>
              <span className={styles.recognizedCount}>
                {reviewedTermIds.size} of {groups.length}
              </span>
            </div>
          </div>

          <ol className={styles.recognizedList}>
            {groups.map((group, index) => {
              const isSelected = group.termId === selectedTermId;
              const isReviewed = reviewedTermIds.has(group.termId);
              const firstOccurrenceId = group.occurrences[0].occurrenceId;

              return (
                <li key={group.termId} className={styles.termRow}>
                  <span className={styles.termNumber} aria-hidden="true">
                    {index + 1}
                  </span>
                  <article
                    ref={(node) => {
                      if (node) termCardRefs.current.set(group.termId, node);
                      else termCardRefs.current.delete(group.termId);
                    }}
                    className={[
                      styles.termCard,
                      isSelected ? styles.termCardSelected : "",
                    ].join(" ")}
                  >
                    <div
                      className={styles.termCardHeader}
                      onClick={() => selectTermFromInteraction(group.termId, firstOccurrenceId)}
                    >
                      <button
                        ref={(node) => {
                          if (node) termSelectButtonRefs.current.set(group.termId, node);
                          else termSelectButtonRefs.current.delete(group.termId);
                        }}
                        type="button"
                        className={styles.termSelectButton}
                        aria-expanded={isSelected}
                        aria-label={`Open ${group.canonicalTerm} details`}
                      >
                        <strong className={styles.termName}>
                          {group.canonicalTerm.charAt(0).toUpperCase() + group.canonicalTerm.slice(1)}
                        </strong>
                      </button>

                      <button
                        type="button"
                        className={[
                          styles.checkCircle,
                          isReviewed ? styles.checkCircleChecked : "",
                        ].join(" ")}
                        aria-pressed={isReviewed}
                        aria-label={
                          isReviewed
                            ? `Mark ${group.canonicalTerm} as not reviewed`
                            : `Mark ${group.canonicalTerm} as reviewed`
                        }
                        onClick={(event) => {
                          event.stopPropagation();
                          toggleReviewed(group.termId);
                        }}
                      >
                        {isReviewed ? <Check size={13} strokeWidth={3} /> : null}
                      </button>
                    </div>

                    {isSelected ? (
                      <div className={styles.termDropdown}>
                        <ContractTermDetails
                          group={group}
                          activeIndex={activeIndex}
                          onStepOccurrence={stepOccurrence}
                        />
                      </div>
                    ) : null}
                  </article>
                </li>
              );
            })}
          </ol>
        </section>

        <section className={styles.panel} aria-label="Contract">
          <div className={styles.panelHeading}>
            <span>CONTRACT</span>
          </div>
          <div className={styles.contractScroll} ref={documentPanelRef}>
            <pre className={styles.documentText}>{contractNodes}</pre>
          </div>
        </section>
      </div>


      {isMobile && selectedGroup ? (
        <MobileResultSheet
          open={isSheetOpen}
          onClose={() => setIsSheetOpen(false)}
          onRestoreFocus={restoreFocusToSelectedTerm}
          title={
            selectedGroup.canonicalTerm.charAt(0).toUpperCase() +
            selectedGroup.canonicalTerm.slice(1)
          }
          position={termPositionLabel}
          onPrevious={() => goToTerm(selectedTermIndex - 1)}
          onNext={() => goToTerm(selectedTermIndex === -1 ? 0 : selectedTermIndex + 1)}
          previousDisabled={!hasPreviousTerm}
          nextDisabled={nextTermDisabled}
          resetKey={selectedTermId}
          ariaLabel={`${selectedGroup.canonicalTerm} details`}
          previousLabel="Previous recognized term"
          nextLabel="Next recognized term"
        >
          <div className={styles.termDropdown}>
            <ContractTermDetails
              group={selectedGroup}
              activeIndex={activeIndex}
              onStepOccurrence={stepOccurrence}
              showCategory
            />
          </div>
        </MobileResultSheet>
      ) : null}
    </section>
  );
}
