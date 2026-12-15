"use client";

// Presentation-only mobile chrome for the result screens. This file adds NOTHING
// to the domain model: it holds no result state, owns no selection, and reuses the
// caller's existing navigation handlers and disabled logic verbatim. The caller
// decides which term is selected and what detail content to render; this file only
// provides the mobile chrome (a portal bottom sheet + a fixed prev/next control)
// so a selected definition stays reachable while the document scrolls.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

import styles from "./MobileResultSheet.module.css";

// Detects the shared mobile result breakpoint (<= 900px). This is the same width
// at which ContractResults stacks its two panels and at which the FocusDashboard
// result wrapper hands scroll ownership to the window, so the mobile interaction
// takes over exactly when the stacked/page-scrolling layout appears — there is no
// width at which the panels are stacked but the inline definition is still used.
// SSR-safe: returns false on the server and on the first client render, then
// updates after mount and on breakpoint changes, so the sheet and fixed nav never
// render (or affect layout) at wider widths.
export function useIsMobileResultView(): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 900px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return isMobile;
}

// True on the client (where document exists), so portal targets are safe to read;
// false during SSR. Both consumers only render once the mobile breakpoint is
// active — after mount — so there is no SSR/hydration path through here.
function useMounted(): boolean {
  const [mounted] = useState(() => typeof document !== "undefined");
  return mounted;
}

// Compact, always-visible previous/next control. It renders no state of its own —
// position text, handlers, and disabled flags are supplied by the host and mirror
// the host's existing header navigation exactly. The host mounts this only on
// mobile and only when results exist.
export function MobileFindingNav({
  position,
  onPrevious,
  onNext,
  previousDisabled,
  nextDisabled,
  ariaLabel = "Result navigation",
  previousLabel = "Previous",
  nextLabel = "Next",
}: {
  position: string;
  onPrevious: () => void;
  onNext: () => void;
  previousDisabled: boolean;
  nextDisabled: boolean;
  ariaLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
}) {
  const mounted = useMounted();
  if (!mounted) return null;

  // Portal to body so no transformed/overflow ancestor can trap or clip the fixed
  // control; it stays put while the analyzed document scrolls.
  return createPortal(
    <div className={styles.fixedNav} role="group" aria-label={ariaLabel}>
      <button
        type="button"
        className={styles.iconButton}
        onClick={onPrevious}
        disabled={previousDisabled}
        aria-label={previousLabel}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <span className={styles.fixedNavPosition}>{position}</span>
      <button
        type="button"
        className={styles.iconButton}
        onClick={onNext}
        disabled={nextDisabled}
        aria-label={nextLabel}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>,
    document.body,
  );
}

// Mobile bottom sheet. Portals into document.body so no ancestor overflow,
// transform, or stacking context can clip it. The header (term name, position,
// previous/next, close) stays sticky while `children` — the host's existing detail
// markup, rendered unchanged — scrolls beneath it.
export function MobileResultSheet({
  open,
  onClose,
  onRestoreFocus,
  title,
  position,
  onPrevious,
  onNext,
  previousDisabled,
  nextDisabled,
  resetKey,
  ariaLabel = "Selected term details",
  previousLabel = "Previous term",
  nextLabel = "Next term",
  children,
}: {
  open: boolean;
  onClose: () => void;
  // Called once the sheet has closed (or unmounted) so the host can return focus
  // to the control that opened it. The host owns that element, so it decides what
  // "the triggering control" means; this component never reaches into the page.
  onRestoreFocus?: () => void;
  title: string;
  position: string;
  onPrevious: () => void;
  onNext: () => void;
  previousDisabled: boolean;
  nextDisabled: boolean;
  // Changing this (the selected term's id) returns the sheet's internal scroll to
  // the top so a new definition begins at its first field. Never touches the page.
  resetKey?: string | number | null;
  ariaLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  children: ReactNode;
}) {
  const mounted = useMounted();
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousOverflowRef = useRef<string>("");

  // Callbacks are held in refs so the lock/listener effect below depends only on
  // `open`. Without this the effect would tear down and re-run on every render of
  // the host (which re-renders on each occurrence step), re-locking the body and
  // stealing focus back to the close button mid-interaction.
  const onCloseRef = useRef(onClose);
  const onRestoreFocusRef = useRef(onRestoreFocus);
  useEffect(() => {
    onCloseRef.current = onClose;
    onRestoreFocusRef.current = onRestoreFocus;
  });

  // While open: lock background scrolling (preserving the current scroll position —
  // no jump to top), move focus into the sheet, and close on Escape. Everything is
  // restored on close and on unmount, so the body is never left permanently locked
  // and focus always returns to the control that opened the sheet.
  useEffect(() => {
    if (!open) return;
    previousOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // preventScroll is essential, not cosmetic: focus() scrolls the focused
    // element into view by default, and on mobile the window is the scroll
    // container, so the default would scroll the page to the top the instant the
    // sheet opens. The sheet is fixed to the viewport and already fully visible.
    closeButtonRef.current?.focus({ preventScroll: true });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflowRef.current;
      onRestoreFocusRef.current?.();
    };
  }, [open]);

  // Reset only the sheet's own scroll when the selected term changes. Stepping
  // occurrences within one term leaves `resetKey` unchanged, so the reader keeps
  // their place in the definition.
  useEffect(() => {
    if (!open) return;
    bodyRef.current?.scrollTo({ top: 0 });
  }, [resetKey, open]);

  if (!mounted || !open) return null;

  return createPortal(
    <>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close term details"
        onClick={onClose}
      />
      <section
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
      >
        <header className={styles.header}>
          <div className={styles.headerText}>
            <h2 className={styles.title}>{title}</h2>
            <span className={styles.position}>{position}</span>
          </div>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onPrevious}
            disabled={previousDisabled}
            aria-label={previousLabel}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            onClick={onNext}
            disabled={nextDisabled}
            aria-label={nextLabel}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button
            ref={closeButtonRef}
            type="button"
            className={styles.iconButton}
            onClick={onClose}
            aria-label="Close term details"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className={styles.body} ref={bodyRef}>
          {children}
        </div>
      </section>
    </>,
    document.body,
  );
}
