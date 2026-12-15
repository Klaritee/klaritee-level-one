"use client";

import { useEffect, useRef, useState } from "react";

import {
  buildCraneShoreeCategorySummary,
  buildCraneShoreeContractOverview,
  buildCraneShoreeProofAndIntegrity,
  buildCraneShoreeRawReport,
  buildCraneShoreeTermsLedger,
  CRANE_SHOREE_END_OFFSET_CONVENTION,
  CRANE_SHOREE_OFFSET_UNIT,
  formatCopyAllHashes,
  formatCopyCategorySummary,
  formatCopyEngineProofFields,
  formatCopyProofAndIntegrity,
  formatCopyTermsLedger,
  formatCopyTermsLedgerRow,
  type CraneShoreeCategorySummaryModel,
  type CraneShoreeCategorySummaryRow,
  type CraneShoreeCategoryTermSummary,
  type CraneShoreeEngineProofField,
  type CraneShoreeEvidenceExcerpt,
  type CraneShoreeHashRow,
  type CraneShoreeIdentityRow,
  type CraneShoreeIntegrityCheck,
  type CraneShoreeIntegrityGroup,
  type CraneShoreeIntegrityStatus,
  type CraneShoreeProofAndIntegrityModel,
  type CraneShoreeRawReportBlock,
  type CraneShoreeRawReportModel,
  type CraneShoreeResultsView,
  type CraneShoreeTermsLedgerModel,
  type CraneShoreeTermsLedgerRow,
} from "@/src/craneShoree/presentation/pretentiousView";

import type { CraneShoreeTermAnalysisResult as CraneShoreeTermResult } from "@/src/craneShoree/terms/types";
import styles from "./ContractPretentiousView.module.css";

const INITIAL_VISIBLE_CATEGORY_TERMS = 3;
const INITIAL_VISIBLE_LEDGER_ROWS = 10;
const LEDGER_ROW_INCREMENT = 10;

function formatMoreTermsLabel(count: number): string {
  return count === 1 ? "Show 1 more term ↓" : `Show ${count} more terms ↓`;
}

function formatMoreRowsLabel(count: number): string {
  return count === 1 ? "Show 1 more ↓" : `Show ${count} more ↓`;
}

function formatOccurrenceCountLabel(count: number): string {
  return count === 1 ? "1 occurrence" : `${count} occurrences`;
}

type CraneShoreePretentiousViewProps = {
  result: CraneShoreeTermResult;
  resultsView: CraneShoreeResultsView;
  onResultsViewChange: (view: CraneShoreeResultsView) => void;
  onNewAnalysis: () => void;
  // Suppresses the Basic/Pretentious toggle and "New contract" button when
  // this view is embedded inside another shell's tab content (see
  // CraneShoreeResults' `embedded` prop). Analysis/rendering is unchanged.
  hideResultsViewToggle?: boolean;
};

async function copyText(value: string): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

function downloadJsonFile(json: string, fileName: string): void {
  if (typeof document === "undefined" || !json) return;
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function formatCountLabel(value: number): string {
  return value.toLocaleString("en-US");
}

export function CraneShoreeResultsViewToggle({
  resultsView,
  onResultsViewChange,
}: {
  resultsView: CraneShoreeResultsView;
  onResultsViewChange: (view: CraneShoreeResultsView) => void;
}) {
  return (
    <div className={styles.viewToggle} role="group" aria-label="Results view">
      <button
        type="button"
        data-results-view="basic"
        aria-pressed={resultsView === "basic"}
        onClick={() => onResultsViewChange("basic")}
        className={[
          styles.viewToggleButton,
          resultsView === "basic" ? styles.viewToggleButtonActive : "",
        ].join(" ")}
      >
        Basic
      </button>
      <button
        type="button"
        data-results-view="pretentious"
        aria-pressed={resultsView === "pretentious"}
        onClick={() => onResultsViewChange("pretentious")}
        className={[
          styles.viewToggleButton,
          resultsView === "pretentious" ? styles.viewToggleButtonActive : "",
        ].join(" ")}
      >
        Pretentious
      </button>
    </div>
  );
}

function IdentityGrid({ rows }: { rows: readonly CraneShoreeIdentityRow[] }) {
  return (
    <dl className={styles.pretentiousIdentityGrid}>
      {rows.map((row) => (
        <div key={row.id} className={styles.pretentiousIdentityRow}>
          <dt className={styles.pretentiousIdentityLabel}>{row.label}</dt>
          <dd className={styles.pretentiousIdentityValue}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function HashRow({
  row,
  copiedId,
  onCopied,
}: {
  row: CraneShoreeHashRow;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  const isCopied = copiedId === row.id;
  return (
    <div className={styles.pretentiousHashRow} data-hash-row={row.id}>
      <span className={styles.pretentiousHashLabel}>{row.label}</span>
      <code className={styles.pretentiousHashValue} data-hash-full={row.value}>
        {row.value}
      </code>
      <button
        type="button"
        className={[styles.pretentiousCopyControl, isCopied ? styles.pretentiousCopyControlCopied : ""]
          .filter(Boolean)
          .join(" ")}
        aria-label={`Copy ${row.label}`}
        onClick={() => {
          void copyText(row.value).then((ok) => {
            if (ok) onCopied(row.id);
          });
        }}
      >
        {isCopied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function occurrenceLabel(count: number): string {
  return `${count} occurrence${count === 1 ? "" : "s"}`;
}

function CategoryTermRow({ term }: { term: CraneShoreeCategoryTermSummary }) {
  const [open, setOpen] = useState(false);
  const panelId = `cs-category-term-${term.termId}`;

  return (
    <div className={styles.categoryTermRow} data-category-term={term.termId}>
      <div className={styles.categoryDisclosure}>
        <button
          type="button"
          className={styles.categoryTermButton}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((previous) => !previous)}
        >
          <span className={styles.categoryTermClosedMain}>
            <span className={styles.categoryTermName}>{term.canonicalTerm}</span>
            <span className={styles.categoryTermMeta}>
              <span className={styles.categoryPill}>{occurrenceLabel(term.occurrenceCount)}</span>
              {term.firstStartOffset !== null ? (
                <span className={styles.categoryPill}>First at {term.firstStartOffset}</span>
              ) : null}
              <code className={styles.categoryCode}>{term.termId}</code>
              <span className={styles.categoryPill}>{term.matchModeSummary}</span>
            </span>
          </span>
          <span className={[styles.categoryChevron, open ? styles.categoryChevronOpen : ""].filter(Boolean).join(" ")} aria-hidden="true">
            ›
          </span>
        </button>
        {open ? (
          <div id={panelId} className={styles.categoryDisclosureBody}>
            {term.registryMetadataUnavailable ? (
              <p className={styles.categoryEmptyNote}>Registry metadata unavailable</p>
            ) : null}
            <dl className={styles.categoryDetailGrid}>
              <div className={styles.categoryDetailRow}>
                <dt>Term ID</dt>
                <dd>{term.termId}</dd>
              </div>
              <div className={styles.categoryDetailRow}>
                <dt>Canonical term</dt>
                <dd>{term.canonicalTerm}</dd>
              </div>
              <div className={styles.categoryDetailRow}>
                <dt>Occurrences</dt>
                <dd>{term.occurrenceCount}</dd>
              </div>
              <div className={styles.categoryDetailRow}>
                <dt>First matched text</dt>
                <dd>{term.firstMatchedText ?? "—"}</dd>
              </div>
              <div className={styles.categoryDetailRow}>
                <dt>First offsets</dt>
                <dd>
                  {term.firstStartOffset !== null && term.firstEndOffset !== null
                    ? `${term.firstStartOffset}–${term.firstEndOffset}`
                    : "—"}
                </dd>
              </div>
              <div className={styles.categoryDetailRow}>
                <dt>Match priority</dt>
                <dd>{term.matchPriority ?? "—"}</dd>
              </div>
              <div className={styles.categoryDetailRow}>
                <dt>Version</dt>
                <dd>{term.version ?? "—"}</dd>
              </div>
              <div className={styles.categoryDetailRow}>
                <dt>Enabled</dt>
                <dd>{term.enabled === null ? "—" : term.enabled ? "Yes" : "No"}</dd>
              </div>
            </dl>
            <div className={styles.categoryDefinitionBlock}>
              <h4 className={styles.categoryDefinitionHeading}>Technical definition</h4>
              <p className={styles.categoryDefinitionCopy}>{term.technicalDefinition ?? "—"}</p>
              <h4 className={styles.categoryDefinitionHeading}>Plain definition</h4>
              <p className={styles.categoryDefinitionCopy}>{term.plainDefinition ?? "—"}</p>
              <h4 className={styles.categoryDefinitionHeading}>Why it matters</h4>
              <p className={styles.categoryDefinitionCopy}>{term.whyItMatters ?? "—"}</p>
              {term.inspectNearby.length > 0 ? (
                <>
                  <h4 className={styles.categoryDefinitionHeading}>Look nearby for</h4>
                  <p className={styles.categoryDefinitionCopy}>{term.inspectNearby.join(", ")}</p>
                </>
              ) : null}
            </div>
            <div className={styles.categoryAliasBlock}>
              <h4 className={styles.categoryDefinitionHeading}>Matched aliases</h4>
              {term.matchedAliases.length === 0 ? (
                <p className={styles.categoryEmptyNote}>No matched aliases returned.</p>
              ) : (
                <ul className={styles.categoryAliasList}>
                  {term.matchedAliases.map((alias) => (
                    <li key={alias.aliasId} className={styles.categoryAliasItem}>
                      <code className={styles.categoryCode}>{alias.aliasId}</code>
                      <span>{alias.text}</span>
                      <span className={styles.categoryPill}>{alias.matchMode ?? "—"}</span>
                      <span className={styles.categoryPill}>
                        Case sensitive: {alias.caseSensitive === null ? "—" : alias.caseSensitive ? "Yes" : "No"}
                      </span>
                      <span className={styles.categoryPill}>{occurrenceLabel(alias.occurrenceCount)}</span>
                      {alias.registryMetadataUnavailable ? (
                        <span className={styles.categoryPill}>Registry metadata unavailable</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CategoryRow({ category }: { category: CraneShoreeCategorySummaryRow }) {
  const [open, setOpen] = useState(false);
  const [showAllTerms, setShowAllTerms] = useState(false);
  const panelId = `cs-category-${category.category}`;
  const topTermLabel =
    category.highestFrequencyTerm === null
      ? "No returned terms"
      : `${category.highestFrequencyTerm} · ${category.highestFrequencyTermCount}`;
  const hasHiddenTerms = category.terms.length > INITIAL_VISIBLE_CATEGORY_TERMS;
  const visibleTerms = showAllTerms
    ? category.terms
    : category.terms.slice(0, INITIAL_VISIBLE_CATEGORY_TERMS);
  const remainingTermCount = Math.max(0, category.terms.length - INITIAL_VISIBLE_CATEGORY_TERMS);

  return (
    <div
      className={styles.categoryRow}
      data-category-row={category.category}
      data-occurrence-count={category.occurrenceCount}
    >
      <div className={styles.categoryDisclosure}>
        <button
          type="button"
          className={styles.categoryRowButton}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((previous) => !previous)}
        >
          <span className={styles.categoryRowClosedMain}>
            <span className={styles.categoryIdentity}>
              <span className={styles.categoryLabel}>{category.label}</span>
              <code className={styles.categoryCode}>{category.category}</code>
            </span>
            <span className={styles.categoryRowMetrics}>
              <span className={styles.categoryMetricPair}>
                <span className={styles.categoryMetricLabel}>Occurrences</span>
                <span className={styles.categoryMetricValue}>{category.occurrenceCount}</span>
              </span>
              <span className={styles.categoryMetricPair}>
                <span className={styles.categoryMetricLabel}>Unique terms</span>
                <span className={styles.categoryMetricValue}>{category.uniqueTermCount}</span>
              </span>
              <span className={styles.categoryMetricPair}>
                <span className={styles.categoryMetricLabel}>Share of returned occurrences</span>
                <span className={styles.categoryMetricValue}>{category.shareLabel}</span>
              </span>
              <span className={styles.categoryMetricPair}>
                <span className={styles.categoryMetricLabel}>Highest-frequency term</span>
                <span className={styles.categoryMetricValue}>{topTermLabel}</span>
              </span>
            </span>
          </span>
          <span className={[styles.categoryChevron, open ? styles.categoryChevronOpen : ""].filter(Boolean).join(" ")} aria-hidden="true">
            ›
          </span>
        </button>
        {open ? (
          <div id={panelId} className={styles.categoryDisclosureBody}>
            <p className={styles.categoryDescription}>{category.description}</p>
            {category.terms.length === 0 ? (
              <p className={styles.categoryEmptyNote}>
                No returned occurrences belong to this category. The category remains visible because
                the Proof View presents the complete configured category catalog.
              </p>
            ) : (
              <>
                <div className={styles.categoryTermList}>
                  {visibleTerms.map((term) => (
                    <CategoryTermRow key={term.termId} term={term} />
                  ))}
                </div>
                {hasHiddenTerms ? (
                  <div className={styles.categoryTermVisibilityControl}>
                    <button
                      type="button"
                      className={styles.categoryTermVisibilityButton}
                      aria-expanded={showAllTerms}
                      onClick={() => setShowAllTerms((previous) => !previous)}
                    >
                      {showAllTerms ? "Show fewer terms ↑" : formatMoreTermsLabel(remainingTermCount)}
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CategorySummarySection({
  categorySummary,
  copiedId,
  onCopied,
}: {
  categorySummary: CraneShoreeCategorySummaryModel;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  return (
    <section className={styles.categorySummary} aria-label="Category Summary" data-section="categories">
      <h2 className={styles.pretentiousSectionHeading}>Category Summary</h2>
      <p className={styles.pretentiousSectionLead}>
        Every configured contract-language category, including categories with no returned occurrences.
      </p>

      <div className={styles.categorySummaryMetrics} data-category-summary-metrics="true">
        <dl className={styles.categorySummaryMetricGrid}>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Configured categories</dt>
            <dd>{categorySummary.totalConfiguredCategories}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Represented categories</dt>
            <dd>{categorySummary.representedCategoryCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Zero-occurrence categories</dt>
            <dd>{categorySummary.zeroOccurrenceCategoryCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Returned occurrences</dt>
            <dd>{categorySummary.totalOccurrences}</dd>
          </div>
        </dl>
        <button
          type="button"
          className={[
            styles.pretentiousCopyAllButton,
            copiedId === "category-summary" ? styles.pretentiousCopyControlCopied : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            void copyText(formatCopyCategorySummary(categorySummary)).then((ok) => {
              if (ok) onCopied("category-summary");
            });
          }}
        >
          {copiedId === "category-summary" ? "Copied" : "Copy Category Summary"}
        </button>
      </div>

      <div className={styles.categoryRowList} data-category-inventory="true">
        {categorySummary.categories.map((category) => (
          <CategoryRow key={category.category} category={category} />
        ))}
      </div>
    </section>
  );
}

function LedgerDetailGroup({
  title,
  rows,
}: {
  title: string;
  rows: readonly { label: string; value: string }[];
}) {
  return (
    <div className={styles.ledgerDetailGroup}>
      <h4 className={styles.ledgerDetailGroupHeading}>{title}</h4>
      <dl className={styles.ledgerDetailGrid}>
        {rows.map((row) => (
          <div key={row.label} className={styles.ledgerDetailRow}>
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function EvidenceExcerpt({ evidence }: { evidence: CraneShoreeEvidenceExcerpt }) {
  const prefix = evidence.text.slice(0, evidence.matchStartInExcerpt);
  const match = evidence.text.slice(evidence.matchStartInExcerpt, evidence.matchEndInExcerpt);
  const suffix = evidence.text.slice(evidence.matchEndInExcerpt);

  return (
    <div className={styles.ledgerEvidenceBlock}>
      <p className={styles.ledgerEvidenceLabel}>Evidence excerpt</p>
      <p className={styles.ledgerEvidenceExcerpt} data-evidence-excerpt="true">
        {evidence.prefixTruncated ? <span className={styles.ledgerEvidenceEllipsis} aria-hidden="true">…</span> : null}
        {prefix}
        <mark className={styles.ledgerEvidenceMark}>{match}</mark>
        {suffix}
        {evidence.suffixTruncated ? <span className={styles.ledgerEvidenceEllipsis} aria-hidden="true">…</span> : null}
      </p>
      <dl className={styles.ledgerEvidenceMeta}>
        <div className={styles.ledgerDetailRow}>
          <dt>Excerpt source start</dt>
          <dd>{evidence.sourceStartOffset}</dd>
        </div>
        <div className={styles.ledgerDetailRow}>
          <dt>Excerpt source end</dt>
          <dd>{evidence.sourceEndOffset}</dd>
        </div>
        <div className={styles.ledgerDetailRow}>
          <dt>Prefix truncated</dt>
          <dd>{evidence.prefixTruncated ? "Yes" : "No"}</dd>
        </div>
        <div className={styles.ledgerDetailRow}>
          <dt>Suffix truncated</dt>
          <dd>{evidence.suffixTruncated ? "Yes" : "No"}</dd>
        </div>
      </dl>
    </div>
  );
}

function DefinitionGroup({ row }: { row: CraneShoreeTermsLedgerRow }) {
  if (!row.registry.available) {
    return (
      <div className={styles.ledgerDetailGroup}>
        <h4 className={styles.ledgerDetailGroupHeading}>Definition</h4>
        <p className={styles.categoryEmptyNote}>Registry metadata unavailable</p>
      </div>
    );
  }

  return (
    <div className={styles.ledgerDetailGroup}>
      <h4 className={styles.ledgerDetailGroupHeading}>Definition</h4>
      <div className={styles.categoryDefinitionBlock}>
        <h5 className={styles.categoryDefinitionHeading}>Technical definition</h5>
        <p className={styles.categoryDefinitionCopy}>{row.registry.technicalDefinition ?? "—"}</p>
        <h5 className={styles.categoryDefinitionHeading}>Plain definition</h5>
        <p className={styles.categoryDefinitionCopy}>{row.registry.plainDefinition ?? "—"}</p>
        <h5 className={styles.categoryDefinitionHeading}>Why it matters</h5>
        <p className={styles.categoryDefinitionCopy}>{row.registry.whyItMatters ?? "—"}</p>
        {row.registry.inspectNearby.length > 0 ? (
          <>
            <h5 className={styles.categoryDefinitionHeading}>Look nearby for</h5>
            <p className={styles.categoryDefinitionCopy}>{row.registry.inspectNearby.join(", ")}</p>
          </>
        ) : null}
      </div>
    </div>
  );
}

function LedgerOccurrenceRow({
  row,
  sourceTextLength,
  copiedId,
  onCopied,
}: {
  row: CraneShoreeTermsLedgerRow;
  sourceTextLength: number;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const panelId = `cs-ledger-${row.occurrenceId}`;
  const copyId = `ledger-row-${row.occurrenceId}`;
  const sequenceLabel = `#${String(row.sequence).padStart(3, "0")}`;
  const offsetLabel = `${row.startOffset}–${row.endOffset}`;

  return (
    <div
      className={styles.ledgerRow}
      data-ledger-row={row.occurrenceId}
      data-ledger-sequence={row.sequence}
    >
      <div className={styles.categoryDisclosure}>
        <button
          type="button"
          className={styles.ledgerRowButton}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((previous) => !previous)}
        >
          <span className={styles.ledgerRowClosedMain}>
            <span className={styles.ledgerRowIdentity}>
              <span className={styles.ledgerSequence}>{sequenceLabel}</span>
              <span className={styles.ledgerTermBlock}>
                <span className={styles.ledgerCanonicalTerm}>{row.canonicalTerm}</span>
                <span className={styles.ledgerMatchedText}>
                  Matched text: <q className={styles.ledgerMatchedQuote}>{row.matchedText}</q>
                </span>
              </span>
            </span>
            <span className={styles.ledgerRowMetrics}>
              <span className={styles.ledgerMetricPair}>
                <span className={styles.ledgerMetricLabel}>Category</span>
                <span className={styles.ledgerMetricValue}>{row.categoryLabel}</span>
              </span>
              <span className={styles.ledgerMetricPair}>
                <span className={styles.ledgerMetricLabel}>Offsets</span>
                <span className={styles.ledgerMetricValue}>
                  <code className={styles.categoryCode}>{offsetLabel}</code>
                </span>
              </span>
              <span className={styles.ledgerMetricPair}>
                <span className={styles.ledgerMetricLabel}>Occurrence ID</span>
                <span className={styles.ledgerMetricValue}>
                  <code className={styles.categoryCode}>{row.occurrenceId}</code>
                </span>
              </span>
              <span className={styles.ledgerMetricPair}>
                <span className={styles.ledgerMetricLabel}>Term ID</span>
                <span className={styles.ledgerMetricValue}>
                  <code className={styles.categoryCode}>{row.termId}</code>
                </span>
              </span>
            </span>
          </span>
          <span className={[styles.categoryChevron, open ? styles.categoryChevronOpen : ""].filter(Boolean).join(" ")} aria-hidden="true">
            ›
          </span>
        </button>
        {open ? (
          <div id={panelId} className={styles.ledgerDisclosureBody} data-ledger-detail={row.occurrenceId}>
            <div className={styles.ledgerExpandedActions}>
              <button
                type="button"
                className={[
                  styles.pretentiousCopyControl,
                  copiedId === copyId ? styles.pretentiousCopyControlCopied : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                aria-label={`Copy occurrence ${row.sequence}`}
                onClick={() => {
                  void copyText(formatCopyTermsLedgerRow(row)).then((ok) => {
                    if (ok) onCopied(copyId);
                  });
                }}
              >
                {copiedId === copyId ? "Copied" : "Copy occurrence"}
              </button>
            </div>

            <div className={styles.ledgerDetailGroups}>
              <LedgerDetailGroup
                title="Occurrence identity"
                rows={[
                  { label: "Sequence", value: String(row.sequence) },
                  { label: "Occurrence ID", value: row.occurrenceId },
                  { label: "Term ID", value: row.termId },
                  { label: "Engine canonical term", value: row.canonicalTerm },
                  {
                    label: "Registry canonical term",
                    value: row.registry.registryCanonicalTerm ?? "—",
                  },
                  { label: "Matched text", value: row.matchedText },
                  { label: "Category", value: row.categoryLabel },
                  { label: "Category ID", value: row.category },
                ]}
              />

              <EvidenceExcerpt evidence={row.evidence} />

              <LedgerDetailGroup
                title="Offsets"
                rows={[
                  { label: "Start offset", value: String(row.startOffset) },
                  { label: "End offset", value: String(row.endOffset) },
                  { label: "Span length", value: String(row.spanLength) },
                  { label: "Offset unit", value: CRANE_SHOREE_OFFSET_UNIT },
                  { label: "End-offset convention", value: CRANE_SHOREE_END_OFFSET_CONVENTION },
                  { label: "Source-text length", value: String(sourceTextLength) },
                ]}
              />

              <LedgerDetailGroup
                title="Registry identity"
                rows={
                  row.registry.available
                    ? [
                        { label: "Registry canonical term", value: row.registry.registryCanonicalTerm ?? "—" },
                        { label: "Term ID", value: row.termId },
                        { label: "Category", value: row.categoryLabel },
                        { label: "Version", value: row.registry.version ?? "—" },
                        {
                          label: "Enabled",
                          value:
                            row.registry.enabled === null ? "—" : row.registry.enabled ? "Yes" : "No",
                        },
                        {
                          label: "Registry match priority",
                          value:
                            row.registry.matchPriority === null
                              ? "—"
                              : String(row.registry.matchPriority),
                        },
                      ]
                    : [{ label: "Registry metadata", value: "Registry metadata unavailable" }]
                }
              />

              <DefinitionGroup row={row} />

              <LedgerDetailGroup
                title="Alias and matching"
                rows={
                  row.alias.available
                    ? [
                        { label: "Alias ID", value: row.alias.aliasId },
                        { label: "Alias text", value: row.alias.text ?? "—" },
                        { label: "Match mode", value: row.alias.matchMode ?? "—" },
                        {
                          label: "Case sensitive",
                          value:
                            row.alias.caseSensitive === null
                              ? "—"
                              : row.alias.caseSensitive
                                ? "Yes"
                                : "No",
                        },
                        {
                          label: "Normalized alias text",
                          value: row.alias.normalizedText ?? "—",
                        },
                        { label: "Occurrence match priority", value: String(row.matchPriority) },
                        {
                          label: "Registry match priority",
                          value:
                            row.registry.matchPriority === null
                              ? "—"
                              : String(row.registry.matchPriority),
                        },
                      ]
                    : [
                        { label: "Alias ID", value: row.alias.aliasId },
                        { label: "Alias metadata", value: "Alias metadata unavailable" },
                        { label: "Occurrence match priority", value: String(row.matchPriority) },
                      ]
                }
              />

              <LedgerDetailGroup
                title="Integrity"
                rows={[
                  {
                    label: "Source offsets in bounds",
                    value: row.offsetsInBounds ? "Yes" : "No",
                  },
                  {
                    label: "Source slice matches returned text",
                    value: row.exactSliceMatches ? "Yes" : "No",
                  },
                  {
                    label: "Registry metadata resolved",
                    value: row.registry.available ? "Available" : "Unavailable",
                  },
                  {
                    label: "Alias metadata resolved",
                    value: row.alias.available ? "Available" : "Unavailable",
                  },
                  {
                    label: "Canonical terms agree",
                    value:
                      row.canonicalTermsAgree === null
                        ? "—"
                        : row.canonicalTermsAgree
                          ? "Yes"
                          : "No",
                  },
                ]}
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function TermsLedgerSection({
  termsLedger,
  copiedId,
  onCopied,
}: {
  termsLedger: CraneShoreeTermsLedgerModel;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  const [visibleRowCount, setVisibleRowCount] = useState(INITIAL_VISIBLE_LEDGER_ROWS);
  const totalRows = termsLedger.rows.length;
  const visibleRows = termsLedger.rows.slice(0, Math.min(visibleRowCount, totalRows));
  const remainingRows = Math.max(0, totalRows - visibleRows.length);
  const nextIncrement = Math.min(LEDGER_ROW_INCREMENT, remainingRows);
  const allRowsVisible = visibleRows.length === totalRows;
  const hasHiddenRows = totalRows > INITIAL_VISIBLE_LEDGER_ROWS;

  function showMoreRows() {
    setVisibleRowCount((current) => Math.min(current + LEDGER_ROW_INCREMENT, totalRows));
  }

  function showAllRows() {
    setVisibleRowCount(totalRows);
  }

  function showFewerRows() {
    setVisibleRowCount(INITIAL_VISIBLE_LEDGER_ROWS);
  }

  return (
    <section className={styles.termsLedger} aria-label="Terms Ledger" data-section="terms-ledger">
      <h2 className={styles.pretentiousSectionHeading}>Terms Ledger</h2>
      <p className={styles.pretentiousSectionLead}>
        Every returned legal-term occurrence in engine reading order, with exact offsets, registry
        identity, and bounded source evidence.
      </p>

      <div className={styles.ledgerSummaryMetrics} data-ledger-summary-metrics="true">
        <dl className={styles.categorySummaryMetricGrid}>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Returned occurrences</dt>
            <dd>{termsLedger.totalOccurrences}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Unique terms</dt>
            <dd>{termsLedger.uniqueTermCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Exact source-slice matches</dt>
            <dd>{termsLedger.exactSliceMatchCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Registry metadata unavailable</dt>
            <dd>{termsLedger.registryMetadataUnavailableCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Alias metadata unavailable</dt>
            <dd>{termsLedger.aliasMetadataUnavailableCount}</dd>
          </div>
        </dl>
        <button
          type="button"
          className={[
            styles.pretentiousCopyAllButton,
            copiedId === "terms-ledger" ? styles.pretentiousCopyControlCopied : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            void copyText(formatCopyTermsLedger(termsLedger)).then((ok) => {
              if (ok) onCopied("terms-ledger");
            });
          }}
        >
          {copiedId === "terms-ledger" ? "Copied" : "Copy Terms Ledger"}
        </button>
      </div>

      {termsLedger.rows.length === 0 ? (
        <p className={styles.categoryEmptyNote}>
          No legal-term occurrences were returned for this analysis.
        </p>
      ) : (
        <>
          <div className={styles.ledgerRowList} data-ledger-inventory="true">
            {visibleRows.map((row) => (
              <LedgerOccurrenceRow
                key={row.occurrenceId}
                row={row}
                sourceTextLength={termsLedger.sourceTextLength}
                copiedId={copiedId}
                onCopied={onCopied}
              />
            ))}
          </div>
          {hasHiddenRows ? (
            <div className={styles.ledgerVisibilityControls}>
              <p className={styles.ledgerVisibleCount}>
                {allRowsVisible
                  ? `Showing all ${formatOccurrenceCountLabel(totalRows)}`
                  : `Showing ${visibleRows.length} of ${formatOccurrenceCountLabel(totalRows)}`}
              </p>
              {allRowsVisible ? (
                <button
                  type="button"
                  className={styles.ledgerVisibilityButton}
                  onClick={showFewerRows}
                >
                  Show fewer ↑
                </button>
              ) : (
                <div className={styles.ledgerVisibilityButtonGroup}>
                  <button
                    type="button"
                    className={styles.ledgerVisibilityButton}
                    onClick={showMoreRows}
                  >
                    {formatMoreRowsLabel(nextIncrement)}
                  </button>
                  <button
                    type="button"
                    className={styles.ledgerVisibilityButton}
                    onClick={showAllRows}
                  >
                    Show all {totalRows}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}

function integrityStatusLabel(status: CraneShoreeIntegrityStatus): string {
  switch (status) {
    case "agree":
      return "Agrees";
    case "disagree":
      return "Does not agree";
    case "available":
      return "Available";
    case "unavailable":
      return "Unavailable";
    case "informational":
      return "Informational";
  }
}

function IntegrityStatusValue({ status }: { status: CraneShoreeIntegrityStatus }) {
  return (
    <span className={styles.integrityStatus} data-integrity-status={status}>
      {integrityStatusLabel(status)}
    </span>
  );
}

function IntegrityCheckRow({ check }: { check: CraneShoreeIntegrityCheck }) {
  return (
    <div className={styles.integrityCheckRow} data-integrity-check={check.id}>
      <div className={styles.integrityCheckHeader}>
        <p className={styles.integrityCheckLabel}>{check.label}</p>
        <IntegrityStatusValue status={check.status} />
      </div>
      <dl className={styles.integrityCheckValues}>
        <div className={styles.integrityCheckValueRow}>
          <dt>Actual</dt>
          <dd>{check.actualValue}</dd>
        </div>
        {check.expectedValue !== undefined ? (
          <div className={styles.integrityCheckValueRow}>
            <dt>Expected</dt>
            <dd>{check.expectedValue}</dd>
          </div>
        ) : null}
      </dl>
      <p className={styles.integrityCheckDescription}>{check.description}</p>
    </div>
  );
}

function IntegrityGroupDisclosure({ group }: { group: CraneShoreeIntegrityGroup }) {
  const [open, setOpen] = useState(false);
  const panelId = `cs-integrity-${group.id}`;

  return (
    <div className={styles.integrityGroup} data-integrity-group={group.id}>
      <div className={styles.categoryDisclosure}>
        <button
          type="button"
          className={styles.integrityGroupButton}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((previous) => !previous)}
        >
          <span className={styles.integrityGroupClosedMain}>
            <span className={styles.integrityGroupTitle}>{group.label}</span>
            <span className={styles.integrityGroupCounts}>
              <span className={styles.categoryPill}>{group.checks.length} observations</span>
              <span className={styles.categoryPill}>Agreements: {group.agreementCount}</span>
              <span className={styles.categoryPill}>Disagreements: {group.disagreementCount}</span>
              {group.unavailableCount > 0 ? (
                <span className={styles.categoryPill}>Unavailable: {group.unavailableCount}</span>
              ) : null}
            </span>
          </span>
          <span className={[styles.categoryChevron, open ? styles.categoryChevronOpen : ""].filter(Boolean).join(" ")} aria-hidden="true">
            ›
          </span>
        </button>
        {open ? (
          <div id={panelId} className={styles.integrityGroupBody}>
            <p className={styles.categoryDescription}>{group.description}</p>
            <div className={styles.integrityCheckList}>
              {group.checks.map((check) => (
                <IntegrityCheckRow key={check.id} check={check} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function EngineProofRow({
  field,
  copiedId,
  onCopied,
}: {
  field: CraneShoreeEngineProofField;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  const copyId = `engine-proof-${field.id}`;
  const isCopied = copiedId === copyId;

  return (
    <div className={styles.engineProofRow} data-engine-proof={field.id}>
      <div className={styles.engineProofHeader}>
        <div className={styles.engineProofIdentity}>
          <h4 className={styles.engineProofLabel}>{field.label}</h4>
          <code className={styles.categoryCode}>{field.canonicalFieldName}</code>
        </div>
        {field.available ? (
          <button
            type="button"
            className={[styles.pretentiousCopyControl, isCopied ? styles.pretentiousCopyControlCopied : ""]
              .filter(Boolean)
              .join(" ")}
            aria-label={`Copy ${field.label}`}
            onClick={() => {
              void copyText(field.value).then((ok) => {
                if (ok) onCopied(copyId);
              });
            }}
          >
            {isCopied ? "Copied" : "Copy"}
          </button>
        ) : null}
      </div>
      <code className={styles.engineProofValue} data-proof-full={field.available ? field.value : undefined}>
        {field.available ? field.value : "Unavailable"}
      </code>
      <p className={styles.engineProofAuthority}>{field.authority}</p>
      <p className={styles.engineProofDescription}>{field.description}</p>
    </div>
  );
}

function ProofAndIntegritySection({
  model,
  copiedId,
  onCopied,
}: {
  model: CraneShoreeProofAndIntegrityModel;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  return (
    <section className={styles.proofIntegrity} aria-label="Proof and Integrity" data-section="proof-integrity">
      <h2 className={styles.pretentiousSectionHeading}>Proof and Integrity</h2>
      <p className={styles.pretentiousSectionLead}>
        Engine-produced deterministic proof fields and presentation-layer consistency observations
        across the returned result.
      </p>

      <div className={styles.proofIntegritySummary} data-proof-integrity-summary="true">
        <dl className={styles.categorySummaryMetricGrid}>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Engine proof fields</dt>
            <dd>
              {model.availableProofFieldCount} of {model.totalProofFieldCount} available
            </dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Consistency observations</dt>
            <dd>{model.totalComparisonCount + model.informationalCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Agreements</dt>
            <dd>{model.agreementCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Disagreements</dt>
            <dd>{model.disagreementCount}</dd>
          </div>
        </dl>
        <button
          type="button"
          className={[
            styles.pretentiousCopyAllButton,
            copiedId === "proof-integrity" ? styles.pretentiousCopyControlCopied : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => {
            void copyText(formatCopyProofAndIntegrity(model)).then((ok) => {
              if (ok) onCopied("proof-integrity");
            });
          }}
        >
          {copiedId === "proof-integrity" ? "Copied" : "Copy Proof & Integrity"}
        </button>
      </div>

      <div className={styles.proofIntegrityPlane}>
        <div className={styles.proofIntegritySubsection}>
          <h3 className={styles.pretentiousSubheading}>Engine Proof</h3>
          <p className={styles.proofPlaneLead}>
            Cryptographic digests already produced by the Crane & Shoree term proof builder and
            passed through unchanged.
          </p>
          <div className={styles.engineProofList}>
            {model.proofFields.map((field) => (
              <EngineProofRow key={field.id} field={field} copiedId={copiedId} onCopied={onCopied} />
            ))}
          </div>
          <button
            type="button"
            className={[
              styles.pretentiousCopyAllButton,
              copiedId === "engine-proof-fields" ? styles.pretentiousCopyControlCopied : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => {
              void copyText(formatCopyEngineProofFields(model)).then((ok) => {
                if (ok) onCopied("engine-proof-fields");
              });
            }}
          >
            {copiedId === "engine-proof-fields" ? "Copied" : "Copy All Proof Fields"}
          </button>
        </div>

        <div className={styles.proofIntegritySubsection}>
          <h3 className={styles.pretentiousSubheading}>Proof Construction</h3>
          <p className={styles.proofPlaneLead}>
            Confirmed construction metadata for the current term proof implementation.
          </p>
          <dl className={styles.proofMetadataGrid}>
            {model.proofMetadata.map((row) => (
              <div key={row.id} className={styles.proofMetadataRow}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
                {row.description ? <dd className={styles.proofMetadataDescription}>{row.description}</dd> : null}
              </div>
            ))}
          </dl>
        </div>

        <div className={styles.proofIntegritySubsection}>
          <h3 className={styles.pretentiousSubheading}>Presentation Consistency</h3>
          <p className={styles.proofPlaneLead}>
            Adapter-calculated comparisons across the returned result and completed presentation
            models. These are not cryptographic proof fields.
          </p>
          <div className={styles.integrityGroupList}>
            {model.integrityGroups.map((group) => (
              <IntegrityGroupDisclosure key={group.id} group={group} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function RawReportBlock({
  block,
  copiedId,
  onCopied,
}: {
  block: CraneShoreeRawReportBlock;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const panelId = `raw-report-panel-${block.id}`;
  const copyId = `raw-report-${block.id}`;
  const isCopied = copiedId === copyId;
  const canCopyOrDownload = block.available && block.json.length > 0;

  return (
    <article className={styles.rawReportBlock} data-raw-report-block={block.id}>
      <div className={styles.rawReportBlockSummary}>
        <div className={styles.rawReportBlockIdentity}>
          <h3 className={styles.rawReportBlockLabel}>{block.label}</h3>
          <p className={styles.rawReportBlockAuthority}>{block.authority}</p>
          <p className={styles.rawReportBlockDescription}>{block.description}</p>
        </div>

        <dl className={styles.rawReportBlockMeta}>
          <div className={styles.rawReportBlockMetaRow}>
            <dt>Characters</dt>
            <dd>{formatCountLabel(block.characterCount)}</dd>
          </div>
          <div className={styles.rawReportBlockMetaRow}>
            <dt>UTF-8 bytes</dt>
            <dd>{formatCountLabel(block.utf8ByteCount)}</dd>
          </div>
          <div className={styles.rawReportBlockMetaRow}>
            <dt>Availability</dt>
            <dd>{block.available ? "Available" : "Unavailable"}</dd>
          </div>
        </dl>

        <div className={styles.rawReportBlockActions}>
          <button
            type="button"
            className={[
              styles.pretentiousCopyControl,
              isCopied ? styles.pretentiousCopyControlCopied : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={`Copy ${block.label} JSON`}
            disabled={!canCopyOrDownload}
            onClick={() => {
              void copyText(block.json).then((ok) => {
                if (ok) onCopied(copyId);
              });
            }}
          >
            {isCopied ? "Copied" : "Copy JSON"}
          </button>
          <button
            type="button"
            className={styles.pretentiousCopyControl}
            aria-label={`Download ${block.label} JSON`}
            disabled={!canCopyOrDownload}
            onClick={() => downloadJsonFile(block.json, block.fileName)}
          >
            Download JSON
          </button>
          <button
            type="button"
            className={styles.rawReportExpandButton}
            aria-expanded={isExpanded}
            aria-controls={panelId}
            aria-label={isExpanded ? `Hide ${block.label} JSON` : `Show ${block.label} JSON`}
            onClick={() => setIsExpanded((current) => !current)}
          >
            {isExpanded ? "Hide JSON" : "View JSON"}
          </button>
        </div>
      </div>

      {!block.available ? (
        <p className={styles.rawReportError} role="status">
          {block.serializationError ?? "This report block could not be serialized."}
        </p>
      ) : null}

      {isExpanded && block.available ? (
        <div className={styles.rawReportJsonPanel} id={panelId}>
          <p className={styles.rawReportJsonPanelNote}>Complete formatted JSON. Scroll within this panel.</p>
          <pre className={styles.rawReportJsonPre}>
            <code>{block.json}</code>
          </pre>
        </div>
      ) : null}
    </article>
  );
}

function RawReportSection({
  model,
  copiedId,
  onCopied,
}: {
  model: CraneShoreeRawReportModel;
  copiedId: string | null;
  onCopied: (id: string) => void;
}) {
  const completeReportBlock = model.blocks.find((block) => block.id === "completeReport");
  const completeCopyId = "raw-report-complete-envelope";
  const completeCopied = copiedId === completeCopyId;
  const canCopyComplete =
    completeReportBlock?.available === true && (completeReportBlock?.json.length ?? 0) > 0;

  return (
    <section className={styles.rawReport} aria-label="Raw Report" data-section="raw-report">
      <h2 className={styles.pretentiousSectionHeading}>Raw Report</h2>
      <p className={styles.pretentiousSectionLead}>
        Formatted JSON for the complete analysis result and the presentation models used by this
        Proof View.
      </p>
      <p className={styles.rawReportAuthorityNote}>
        The combined report envelope is created by the presentation layer and is not an
        independently recomputed engine receipt.
      </p>
      <p className={styles.rawReportSourceTextNotice}>
        Downloaded analysis reports include the submitted contract text.
      </p>

      <div className={styles.rawReportSummary} data-raw-report-summary="true">
        <dl className={styles.categorySummaryMetricGrid}>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Report blocks</dt>
            <dd>{model.totalBlockCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Available blocks</dt>
            <dd>{model.availableBlockCount}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Complete report characters</dt>
            <dd>{formatCountLabel(model.completeEnvelopeCharacterCount)}</dd>
          </div>
          <div className={styles.categorySummaryMetricRow}>
            <dt>Complete report UTF-8 bytes</dt>
            <dd>{formatCountLabel(model.completeEnvelopeUtf8ByteCount)}</dd>
          </div>
        </dl>

        <div className={styles.rawReportSectionActions}>
          <button
            type="button"
            className={[
              styles.pretentiousCopyAllButton,
              completeCopied ? styles.pretentiousCopyControlCopied : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label="Copy Complete Report Envelope JSON"
            disabled={!canCopyComplete}
            onClick={() => {
              if (!completeReportBlock) return;
              void copyText(completeReportBlock.json).then((ok) => {
                if (ok) onCopied(completeCopyId);
              });
            }}
          >
            {completeCopied ? "Copied" : "Copy Complete Report"}
          </button>
          <button
            type="button"
            className={styles.pretentiousCopyAllButton}
            aria-label="Download Complete Report Envelope JSON"
            disabled={!canCopyComplete}
            onClick={() => {
              if (!completeReportBlock) return;
              downloadJsonFile(completeReportBlock.json, completeReportBlock.fileName);
            }}
          >
            Download Complete Report
          </button>
        </div>
      </div>

      <div className={styles.rawReportBlockList}>
        {model.blocks.map((block) => (
          <RawReportBlock key={block.id} block={block} copiedId={copiedId} onCopied={onCopied} />
        ))}
      </div>
    </section>
  );
}

export default function CraneShoreePretentiousView({
  result,
  resultsView,
  onResultsViewChange,
  onNewAnalysis,
  hideResultsViewToggle = false,
}: CraneShoreePretentiousViewProps) {
  const overview = buildCraneShoreeContractOverview(result);
  const categorySummary = buildCraneShoreeCategorySummary(result);
  const termsLedger = buildCraneShoreeTermsLedger(result);
  const proofAndIntegrity = buildCraneShoreeProofAndIntegrity(result, categorySummary, termsLedger);
  const rawReport = buildCraneShoreeRawReport(
    result,
    overview,
    categorySummary,
    termsLedger,
    proofAndIntegrity,
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  function markCopied(id: string) {
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    setCopiedId(id);
    copiedTimerRef.current = setTimeout(() => setCopiedId(null), 1300);
  }

  return (
    <main
      className={`${styles.pretentiousPage} crane-shoree-pretentious-page`}
      data-crane-shoree-pretentious-page="true"
      aria-label="Pretentious metadata results"
    >
      <header className={styles.pretentiousHeader}>
        <div className={styles.pretentiousHeaderTop}>
          <div className={styles.pretentiousHeadingBlock}>
            <h1 className={styles.pretentiousTitle}>Pretentious Metadata</h1>
          </div>
          {!hideResultsViewToggle ? (
            <div className={styles.pretentiousActions}>
              <CraneShoreeResultsViewToggle
                resultsView={resultsView}
                onResultsViewChange={onResultsViewChange}
              />
              <button type="button" className={styles.pretentiousNewAnalysisButton} onClick={onNewAnalysis}>
                New contract
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <div className={styles.pretentiousScroll} data-pretentious-scroll="true">
        <section className={styles.contractOverview} aria-label="Contract Overview">
          <h2 className={styles.pretentiousSectionHeading}>Contract Overview</h2>
          <p className={styles.pretentiousSectionLead}>
            A technical summary of the submitted text, detected legal-term occurrences, registry
            identity, and deterministic proof values.
          </p>

          <div className={styles.pretentiousMetricsGrid} aria-label="Overview metrics">
            {overview.metrics.map((metric) => (
              <div key={metric.id} className={styles.pretentiousMetricCard} data-metric={metric.id}>
                <span className={styles.pretentiousMetricLabel}>{metric.label}</span>
                <span className={styles.pretentiousMetricValue}>{metric.value}</span>
                {metric.description ? (
                  <span className={styles.pretentiousMetricDescription}>{metric.description}</span>
                ) : null}
              </div>
            ))}
          </div>

          <div className={styles.pretentiousSubsection}>
            <h3 className={styles.pretentiousSubheading}>Analysis Identity</h3>
            <IdentityGrid rows={overview.analysisIdentity} />
          </div>

          <div className={styles.pretentiousSubsection}>
            <h3 className={styles.pretentiousSubheading}>Registry Identity</h3>
            <IdentityGrid rows={overview.registryIdentity} />
          </div>

          <div className={styles.pretentiousSubsection}>
            <h3 className={styles.pretentiousSubheading}>Analysis Hashes</h3>
            {overview.hashes.length === 0 ? (
              <p className={styles.pretentiousEmptyNote}>No analysis hashes were returned.</p>
            ) : (
              <>
                <div className={styles.pretentiousHashList}>
                  {overview.hashes.map((row) => (
                    <HashRow key={row.id} row={row} copiedId={copiedId} onCopied={markCopied} />
                  ))}
                </div>
                <button
                  type="button"
                  className={[
                    styles.pretentiousCopyAllButton,
                    copiedId === "all-hashes" ? styles.pretentiousCopyControlCopied : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => {
                    void copyText(formatCopyAllHashes(overview.hashes)).then((ok) => {
                      if (ok) markCopied("all-hashes");
                    });
                  }}
                >
                  {copiedId === "all-hashes" ? "Copied" : "Copy All Hashes"}
                </button>
              </>
            )}
          </div>
        </section>

        <CategorySummarySection categorySummary={categorySummary} copiedId={copiedId} onCopied={markCopied} />
        <TermsLedgerSection termsLedger={termsLedger} copiedId={copiedId} onCopied={markCopied} />
        <ProofAndIntegritySection model={proofAndIntegrity} copiedId={copiedId} onCopied={markCopied} />
        <RawReportSection model={rawReport} copiedId={copiedId} onCopied={markCopied} />
      </div>
    </main>
  );
}
