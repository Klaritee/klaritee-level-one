import { cssString, longDate } from "../../shared/report/text";
import type { CraneReportData } from "./craneReportTypes";
/**
 * Shared print-page contract for Klaritee Focus multi-page reports.
 * The physical Letter page, including the margin area, uses house paper.
 * Content stays inside the established half-inch text-safe area.
 */
const PAPER = "#f4f0e6";

/** Same page geometry, full-sheet stock color and running provenance for every long report. */
export function cranePrintPageStyle(
  metadata: Pick<CraneReportData["metadata"], "generatedAt" | "analysisId" | "documentName">,
): string {
  const left = `Issued ${longDate(metadata.generatedAt)} · ${metadata.documentName} · ${metadata.analysisId}`;
  return `<style>@page{size:Letter;margin:0.5in;background-color:${PAPER};
@bottom-left{content:${cssString(left)};font:9px Helvetica,"Helvetica Neue",Arial,sans-serif;color:#8b8475}
@bottom-right{content:"Page " counter(page) " of " counter(pages);font:9px Helvetica,"Helvetica Neue",Arial,sans-serif;color:#8b8475}}
@media print{html,body{background:${PAPER}!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>`;
}
