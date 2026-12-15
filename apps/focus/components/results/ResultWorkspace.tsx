"use client";

import { useMemo, type ReactNode } from "react";
import ContractPretentiousView from "@/components/contract/ContractPretentiousView";
import ContractReports from "@/components/contract/ContractReports";
import ContractResults from "@/components/contract/ContractResults";
import type { ReportIssue } from "@/components/results/ReportsPanel";
import ResultTabs, { type ResultView } from "@/components/results/ResultTabs";
import SpottedView from "@/components/results/SpottedView";
import { buildTermGroups as buildContractGroups } from "@/src/craneShoree/presentation/buildTermHighlights";
import { contractCategoryLabel } from "@/src/craneShoree/terms/categories";
import type { CraneShoreeTermAnalysisResult } from "@/src/craneShoree/terms/types";

type ResultWorkspaceProps = {
  contractResult: CraneShoreeTermAnalysisResult | null;
  resultView: ResultView;
  onResultViewChange: (view: ResultView) => void;
  /** Starts a new analysis. */
  onNewAnalysis: () => void;
  /** Optional bar above the result tabs, such as the sample selector. */
  header?: ReactNode;
  /**
   * Set for a public sample rather than a signed-in run: the firm and matter
   * its reports open issued under. Features that call a signed-in endpoint
   * are left out.
   */
  sample?: ReportIssue;
};

/**
 * The result tabs and the four result views. Shared by the dashboard and the
 * public sample results, so a sample shows exactly what a signed-in run shows.
 */
export default function ResultWorkspace({
  contractResult,
  resultView,
  onResultViewChange,
  onNewAnalysis,
  header,
  sample,
}: ResultWorkspaceProps) {
  const spottedItems = useMemo(() => {
    if (contractResult) {
      return buildContractGroups(contractResult.occurrences).map((group) => ({
        groupId: group.termId,
        canonicalTerm: group.canonicalTerm,
        occurrenceCount: group.occurrenceCount,
        category: contractCategoryLabel(group.category),
      }));
    }

    return [];
  }, [contractResult]);

  return (
    <section className="flex h-screen min-h-0 flex-col overflow-hidden max-[900px]:h-auto max-[900px]:min-h-screen max-[900px]:overflow-visible">
      {header}
      <ResultTabs
        active={resultView}
        onChange={onResultViewChange}
        showReports={contractResult !== null}
      />

      <div
        className={[
          "min-h-0 flex-1",
          resultView === "spotted"
            ? "overflow-auto bg-[#f7f4ee]"
            : "overflow-auto",
          "max-[900px]:overflow-visible",
        ].join(" ")}
      >
        {resultView === "spotted" ? (
          <SpottedView groups={spottedItems} />
        ) : resultView === "reports" && contractResult ? (
          <ContractReports result={contractResult} sample={sample} />
        ) : resultView === "pretentious" ? (
          contractResult ? (
            <ContractPretentiousView
              result={contractResult}
              resultsView="pretentious"
              onResultsViewChange={() => {}}
              onNewAnalysis={onNewAnalysis}
              hideResultsViewToggle
            />
          ) : null
        ) : contractResult ? (
          <ContractResults result={contractResult} />
        ) : null}
      </div>
    </section>
  );
}
