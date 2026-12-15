import type { CraneShoreeTermAnalysisResult } from "../terms/types";
import {
  buildCraneAnnotatedRedlineDocx,
  type RedlineSkippedMark,
} from "./craneAnnotatedRedline";
import { buildCraneShoreeReportData } from "./buildCraneShoreeReportData";
import {
  renderCraneCompanionArtifact,
  type CraneCompanionKind,
} from "./craneCompanionArtifacts";
import { craneRawDiagnosticTemplate } from "./craneRawDiagnostic";
import { craneExecutiveSummaryTemplate } from "./craneExecutiveSummaryTemplate";
import { craneCategoryCoverageTemplate } from "./craneCategoryCoverageTemplate";
import { issuerSlug, resolveIssuerName } from "../../shared/report/issuer";
import { saveBar } from "../../shared/report/saveBar";

/** Every downloadable Crane & Shoree contract-analysis artifact. */
export type CraneArtifactKind =
  | "diagnostic-report"
  | "executive-summary"
  | "category-coverage"
  | "annotated-redline"
  | CraneCompanionKind;

/** The HTML artifacts, which the HTML document generator handles. */
export type CraneHtmlArtifactKind = Exclude<CraneArtifactKind, "annotated-redline">;

const SLUG: Record<CraneArtifactKind, string> = {
  "diagnostic-report": "contracts-diagnostic-report",
  "executive-summary": "executive-summary",
  "category-coverage": "category-coverage",
  "annotated-redline": "annotated-redline",
  certificate: "certificate-of-contract-analysis",
  "proof-and-evidence": "proof-and-evidence",
  "report-of-findings": "report-of-findings",
  "flagged-clauses": "flagged-clauses",
};

export const CRANE_ARTIFACT_LABELS: Record<CraneArtifactKind, string> = {
  "diagnostic-report": "Compliance & Governance Report",
  "executive-summary": "Executive Summary",
  "category-coverage": "Category Coverage",
  "annotated-redline": "Annotated Redline",
  "report-of-findings": "Report of Findings",
  "flagged-clauses": "Flagged Clauses",
  "proof-and-evidence": "Audit",
  certificate: "Certificate of Analysis",
};

/** File extension per artifact. The redline is a Word document; the rest are HTML/PDF. */
const ARTIFACT_EXTENSION: Record<CraneArtifactKind, string> = {
  "diagnostic-report": "pdf",
  "executive-summary": "pdf",
  "category-coverage": "pdf",
  "annotated-redline": "docx",
  certificate: "pdf",
  "proof-and-evidence": "pdf",
  "report-of-findings": "pdf",
  "flagged-clauses": "pdf",
};

function shortId(analysisId: string): string {
  return analysisId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 12) || "analysis";
}

export function buildCraneArtifactFilename(
  kind: CraneArtifactKind,
  analysisId: string,
  generatedAt: string,
  issuerName?: string,
): string {
  const date = generatedAt.slice(0, 10);
  return `${issuerSlug(resolveIssuerName(issuerName))}-${SLUG[kind]}_${shortId(analysisId)}_${date}.${ARTIFACT_EXTENSION[kind]}`;
}

export type CraneArtifactDocument = { html: string; filename: string; title: string };

export type GenerateCraneOptions = {
  generatedAt: string;
  documentName?: string;
  analysisMode?: string;
  /** The firm the reports are issued under. Klaritee when omitted. */
  issuerName?: string;
};

/** Pure: builds the report model and renders the requested HTML artifact. */
export function generateCraneArtifactDocument(
  kind: CraneArtifactKind,
  result: CraneShoreeTermAnalysisResult,
  options: GenerateCraneOptions,
): CraneArtifactDocument {
  // The annotated redline is a .docx binary — it has its own generator and delivery path.
  if (kind === "annotated-redline") {
    throw new Error(
      "The annotated redline is a .docx binary; call generateCraneAnnotatedRedline().",
    );
  }
  const data = buildCraneShoreeReportData(result, {
    generatedAt: options.generatedAt,
    documentName: options.documentName,
    analysisMode: options.analysisMode,
  });
  const issuer = resolveIssuerName(options.issuerName);
  const body =
    kind === "diagnostic-report"
      ? craneRawDiagnosticTemplate(data, issuer)
      : kind === "executive-summary"
        ? craneExecutiveSummaryTemplate(data, issuer)
        : kind === "category-coverage"
          ? craneCategoryCoverageTemplate(data, issuer)
          : renderCraneCompanionArtifact(kind, data, issuer);
  const filename = buildCraneArtifactFilename(kind, data.metadata.analysisId, options.generatedAt, issuer);
  // Inject the on-screen Save control just before </body>.
  const html = body.replace(/<\/body>/i, `${saveBar(filename.replace(/\.pdf$/, ".html"))}</body>`);
  return { html, filename, title: filename.replace(/\.pdf$/, "") };
}

// ── Annotated Redline (.docx binary) ─────────────────────────────────────────

export type CraneAnnotatedRedlineArtifact = {
  bytes: Uint8Array;
  filename: string;
  title: string;
  /** Number of occurrences marked (== the comment count). */
  markedCount: number;
  /** Occurrences skipped for failing the span invariant (never guessed). */
  skipped: RedlineSkippedMark[];
};

/**
 * Pure: builds the report model and assembles the Annotated Redline .docx. It
 * carries the same Analysis ID and hashes as every other artifact from the run.
 */
export function generateCraneAnnotatedRedline(
  result: CraneShoreeTermAnalysisResult,
  options: GenerateCraneOptions,
): CraneAnnotatedRedlineArtifact {
  const data = buildCraneShoreeReportData(result, {
    generatedAt: options.generatedAt,
    documentName: options.documentName,
    analysisMode: options.analysisMode,
  });
  const { bytes, markedCount, skipped } = buildCraneAnnotatedRedlineDocx(
    data,
    result.sourceText,
    resolveIssuerName(options.issuerName),
  );
  const filename = buildCraneArtifactFilename(
    "annotated-redline",
    data.metadata.analysisId,
    options.generatedAt,
    options.issuerName,
  );
  return {
    bytes,
    filename,
    title: filename.replace(/\.docx$/, ""),
    markedCount,
    skipped,
  };
}
