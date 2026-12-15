import { useState, type ReactNode } from "react";
import { DEFAULT_REPORT_ISSUER } from "@/src/shared/report/issuer";
import styles from "./ReportsPanel.module.css";

/**
 * The Reports tab for contract results: the firm the reports are issued under
 * and the matter, then the key reports, then the rest. Presentation only. Each
 * caller owns its report kinds, its generators and its pending state.
 */

/** The firm and matter a public sample's reports open issued under. */
export type ReportIssue = { issuer: string; matter: string };

export type ReportButton = {
  id: string;
  label: string;
  /** What the button produces, shown beside the label. */
  format: "Report" | "Word";
  onOpen: () => void;
};

/**
 * Pending and error state for one panel. run() prepares one report at a time:
 * while one is pending every other request is ignored, and a failure shows the
 * caller's message. Work may be synchronous or return a promise.
 */
export function useReportRunner() {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(id: string, failure: string, work: () => void | Promise<void>) {
    if (pending !== null) return;
    setPending(id);
    setError(null);
    try {
      await work();
    } catch {
      setError(failure);
    } finally {
      setPending(null);
    }
  }

  return { pending, error, setError, run };
}

/** The message shown when the browser blocks the report's new tab. */
export const POPUP_BLOCKED = "Allow pop-ups for this site to open the report, then try again.";

export function ReportsPanel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className={styles.panel} aria-label={label}>
      {children}
    </section>
  );
}

export function IssuerFields({
  idPrefix,
  issuer,
  onIssuerChange,
  matter,
  onMatterChange,
  matterLabel,
  matterPlaceholder,
}: {
  idPrefix: string;
  issuer: string;
  onIssuerChange: (value: string) => void;
  matter: string;
  onMatterChange: (value: string) => void;
  matterLabel: string;
  matterPlaceholder: string;
}) {
  return (
    <div className={styles.fields}>
      <div className={styles.field}>
        <label htmlFor={`${idPrefix}-issuer`}>Issue reports under</label>
        <input
          id={`${idPrefix}-issuer`}
          value={issuer}
          onChange={(event) => onIssuerChange(event.target.value)}
          placeholder={DEFAULT_REPORT_ISSUER}
          autoComplete="organization"
        />
      </div>
      <div className={styles.field}>
        <label htmlFor={`${idPrefix}-matter`}>{matterLabel}</label>
        <input
          id={`${idPrefix}-matter`}
          value={matter}
          onChange={(event) => onMatterChange(event.target.value)}
          placeholder={matterPlaceholder}
        />
      </div>
    </div>
  );
}

export function ReportGroup({
  heading,
  reports,
  pending,
}: {
  heading: string;
  reports: readonly ReportButton[];
  /** The id of the report being prepared, if any. Every button waits while one is. */
  pending: string | null;
}) {
  return (
    <>
      <h2 className={styles.heading}>{heading}</h2>
      <div className={styles.grid}>
        {reports.map((report) => (
          <button
            key={report.id}
            type="button"
            className={styles.report}
            disabled={pending !== null}
            onClick={report.onOpen}
          >
            <span>{report.label}</span>
            <span className={styles.kind}>{pending === report.id ? "Opening" : report.format}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function ReportError({ message }: { message: string | null }) {
  return message ? (
    <p role="alert" className={styles.error}>
      {message}
    </p>
  ) : null;
}

/** The section heading style, for panel sections a caller adds itself. */
export const reportHeadingClass = styles.heading;
