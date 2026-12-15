"use client";

import { useState } from "react";
import {
  IssuerFields,
  ReportError,
  ReportGroup,
  POPUP_BLOCKED,
  ReportsPanel,
  type ReportButton,
  type ReportIssue,
  useReportRunner,
} from "@/components/results/ReportsPanel";
import {
  CRANE_ARTIFACT_LABELS,
  generateCraneAnnotatedRedline,
  generateCraneArtifactDocument,
  type CraneArtifactKind,
} from "@/src/craneShoree/report/craneReportDownload";
import type { CraneShoreeTermAnalysisResult } from "@/src/craneShoree/terms/types";
import { DEFAULT_REPORT_ISSUER } from "@/src/shared/report/issuer";
import { DOCX_MIME, downloadBytes, openHtmlDocument } from "@/src/shared/report/openHtmlDocument";

/** The five reports shown first. The Compliance & Governance Report carries the full JSON record. */
const KEY_REPORTS: readonly CraneArtifactKind[] = [
  "executive-summary",
  "report-of-findings",
  "flagged-clauses",
  "certificate",
  "diagnostic-report",
];

/** Every other report. The Annotated Redline is the Word file. */
const FURTHER_REPORTS: readonly CraneArtifactKind[] = [
  "category-coverage",
  "proof-and-evidence",
  "annotated-redline",
];

/**
 * Contract reports for one result, issued under any firm's name. With
 * `sample`, the panel serves a public sample and the firm and agreement start
 * filled in.
 */
export default function ContractReports({
  result,
  sample,
}: {
  result: CraneShoreeTermAnalysisResult;
  sample?: ReportIssue;
}) {
  const [issuer, setIssuer] = useState(sample?.issuer ?? DEFAULT_REPORT_ISSUER);
  const [agreement, setAgreement] = useState(sample?.matter ?? "");
  const { pending, error, setError, run } = useReportRunner();

  const options = () => ({ generatedAt: new Date().toISOString(), issuerName: issuer, documentName: agreement });

  const toButton = (kind: CraneArtifactKind): ReportButton =>
    kind === "annotated-redline"
      ? {
          id: kind,
          label: CRANE_ARTIFACT_LABELS[kind],
          format: "Word",
          onOpen: () =>
            void run(kind, "Redline generation failed. Please try again.", () => {
              const doc = generateCraneAnnotatedRedline(result, options());
              downloadBytes(doc.bytes, doc.filename, DOCX_MIME);
            }),
        }
      : {
          id: kind,
          label: CRANE_ARTIFACT_LABELS[kind],
          format: "Report",
          onOpen: () =>
            void run(kind, "Report generation failed. Please try again.", () => {
              const doc = generateCraneArtifactDocument(kind, result, options());
              if (!openHtmlDocument(doc.html)) setError(POPUP_BLOCKED);
            }),
        };

  return (
    <ReportsPanel label="Contract reports">
      <IssuerFields
        idPrefix="contract"
        issuer={issuer}
        onIssuerChange={setIssuer}
        matter={agreement}
        onMatterChange={setAgreement}
        matterLabel="Agreement"
        matterPlaceholder="Name of the agreement"
      />

      <ReportGroup heading="Key reports" reports={KEY_REPORTS.map(toButton)} pending={pending} />
      <ReportGroup heading="Further reports" reports={FURTHER_REPORTS.map(toButton)} pending={pending} />

      <ReportError message={error} />
    </ReportsPanel>
  );
}
