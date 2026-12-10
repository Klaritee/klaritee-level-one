"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import type { ContractFinding, Section } from "@/app/lib/verify/lenses/contract/types";
import { CONTRACT_DETECTOR_MAP } from "@/app/lib/verify/lenses/contract/detectors/registry";
import { buildHighlightMap, type HighlightSpan } from "./workspaceUtils";
import styles from "@/app/styles/contracts.module.css";

const SEV_ORDER: Record<string, number> = { CRITICAL: 0, HIGH: 1, MED: 2, LOW: 3 };

type GroupConfig = {
  key: ContractFinding["severity"];
  label: string;
  dot: string;
  color: string;
};

const GROUPS: GroupConfig[] = [
  { key: "CRITICAL", label: "CRITICAL · REQUIRES IMMEDIATE ACTION", dot: "#7a1f2e", color: "#7a1f2e" },
  { key: "HIGH", label: "HIGH · REQUIRES NEGOTIATION", dot: "#8b4a0e", color: "#8b4a0e" },
  { key: "MED", label: "MED · REVIEW RECOMMENDED", dot: "#e8b84b", color: "#c49a1a" },
  { key: "LOW", label: "LOW · NOTED FOR REFERENCE", dot: "#52a877", color: "#1e4d35" },
];

const DIMENSION_INFO: Record<string, string> = {
  Structural:
    "This score measures how well the contract is organized and internally consistent. It checks whether clauses are properly numbered, cross-referenced, and logically ordered. Missing sections, broken references, or contradictory provisions will lower this score. A high structural score means the document can be reliably parsed and enforced. Structural issues are often overlooked but can create ambiguity that voids key protections.",
  Obligation:
    "This score measures how clearly each party's duties and responsibilities are defined. Vague language like \"reasonable efforts\" or \"as applicable\" without definition reduces this score. A strong obligation score means both parties know exactly what is required of them and when. Asymmetric obligations — where one party bears significantly more burden — are also flagged here. Low obligation scores are a common source of disputes after execution.",
  Temporal:
    "This score measures how well the contract handles time — deadlines, notice periods, term length, and renewal mechanics. Missing expiration dates or auto-renewal clauses with no opt-out window lower this score. A high temporal score means all time-sensitive obligations have clear triggers and consequences. Ambiguous timelines can create perpetual commitments your client did not intend to make. Temporal gaps are especially common in SaaS and service agreements.",
  Liability:
    "This score measures how clearly risk is allocated between the parties. It evaluates liability caps, indemnification obligations, limitation of damages clauses, and exclusions. A low score means your client may be exposed to uncapped financial liability in the event of a breach. Strong liability language defines exactly what each party is responsible for and sets enforceable limits. This dimension carries the highest financial consequence of the five.",
  Economic:
    "This score measures how well the financial terms of the contract are defined. It covers payment schedules, fee structures, penalties, price adjustment mechanisms, and refund or credit terms. Vague pricing language or missing remedies for non-payment will lower this score. A high economic score means there is no ambiguity about what is owed, when, and under what conditions. Economic gaps are frequently exploited in vendor-favorable contracts to shift costs post-signature.",
};

const DRAFT_LANGUAGE_COMING_SOON =
  "Klaritee will write the clause for you. Select any flagged provision and Draft Language will generate a fully redlined replacement — precise, enforceable language tailored to your contract type and negotiating position. You'll be able to review the suggested clause side-by-side with the original, accept or modify it inline, and copy it directly into your document. No starting from a blank page. No generic templates. Language written for your specific exposure, ready to negotiate.";

function OverlayDocumentViewer({
  documentText,
  findings,
  sections,
  activeFinding,
}: {
  documentText: string;
  findings: ContractFinding[];
  sections: Section[];
  activeFinding: ContractFinding;
}) {
  const highlights = useMemo(() => buildHighlightMap(findings), [findings]);
  const activeSpanRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    requestAnimationFrame(() => {
      activeSpanRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [activeFinding]);

  const renderWithHighlights = (text: string, scopedHighlights: HighlightSpan[]) => {
    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    for (const highlight of scopedHighlights) {
      const start = Math.max(highlight.start, cursor);
      const end = Math.min(highlight.end, text.length);
      if (start >= end) continue;
      if (start > cursor) nodes.push(text.slice(cursor, start));
      const isMed = highlight.severity === "MED";
      const isLow = highlight.severity === "LOW";
      const isActive = highlight.finding.code === activeFinding.code;
      nodes.push(
        <mark
          key={`${highlight.start}-${highlight.end}-${highlight.finding.code}`}
          ref={isActive ? (el) => { activeSpanRef.current = el; } : undefined}
          style={{
            background: isActive ? "#fdf3e7" : "transparent",
            color: "#3a3630",
            borderBottom: `2px solid ${isLow ? "#52b788" : isMed ? "#e8b84b" : "#b5722a"}`,
            borderRadius: isActive ? 3 : 2,
            padding: isActive ? "2px 2px" : "1px 0",
            cursor: "default",
            outline: isActive ? "2px solid #f0d4a8" : "none",
            outlineOffset: 1,
          }}
        >
          {text.slice(start, end)}
        </mark>,
      );
      cursor = end;
    }
    if (cursor < text.length) nodes.push(text.slice(cursor));
    return nodes;
  };

  if (sections.length === 0) {
    return (
      <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>
        {renderWithHighlights(documentText, highlights)}
      </p>
    );
  }

  return (
    <>
      {sections.map((section, index) => {
        const sectionStart = section.sourceSpan.start;
        const sectionEnd = section.sourceSpan.end;
        const sectionText = documentText.slice(sectionStart, sectionEnd);
        const scoped = highlights
          .filter((h) => h.start < sectionEnd && h.end > sectionStart)
          .map((h) => ({
            ...h,
            start: Math.max(0, h.start - sectionStart),
            end: Math.min(sectionEnd, h.end) - sectionStart,
          }))
          .filter((h) => h.end > h.start);
        return (
          <div key={section.id} style={{ marginBottom: 16 }}>
            <div style={{
              fontFamily: '"DM Sans", sans-serif',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.8px",
              textTransform: "uppercase" as const,
              color: "#9c9484",
              marginBottom: 8,
              marginTop: index === 0 ? 0 : 20,
            }}>
              {section.number} {section.title}
            </div>
            <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>
              {renderWithHighlights(sectionText, scoped)}
            </p>
          </div>
        );
      })}
    </>
  );
}

function ViewInContractOverlay({
  finding,
  documentText,
  findings,
  sections,
  onClose,
}: {
  finding: ContractFinding;
  documentText: string;
  findings: ContractFinding[];
  sections: Section[];
  onClose: () => void;
}) {
  const detector = CONTRACT_DETECTOR_MAP.get(finding.code);
  const occurrence = finding.occurrences[0];

  return (
    <>
      <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(26,24,20,0.22)", zIndex: 40 }} />
      <aside style={{
        position: "fixed", top: 0, right: 0,
        width: "70vw", height: "100vh",
        background: "#ffffff", borderLeft: "1px solid #e4dfd5",
        boxShadow: "-12px 0 40px rgba(0,0,0,0.10)",
        zIndex: 41, display: "flex", flexDirection: "column", overflow: "hidden",
      }}>
        {/* Header */}
        <div style={{
          padding: "16px 28px", borderBottom: "1px solid #e4dfd5",
          background: "#fdf3e7", display: "flex", alignItems: "flex-start",
          justifyContent: "space-between", gap: 20, flexShrink: 0,
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.8px", textTransform: "uppercase" as const, color: "#b5722a", marginBottom: 4 }}>
              {finding.contractCategory} · {finding.code}
            </div>
            {/* FIX 1: was Cormorant Garamond */}
            <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 16, fontWeight: 600, color: "#18160f", marginBottom: 6, lineHeight: 1.3 }}>
              {detector?.title ?? finding.code}
            </div>
            <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 12.5, color: "#5c5748", lineHeight: 1.6 }}>
              {finding.why}
            </div>
          </div>
          {(occurrence?.repair?.replacement ?? detector?.description) && (
            <div style={{ flexShrink: 0, maxWidth: 280, background: "#e6f0eb", border: "1px solid #c8ddc8", borderRadius: 7, padding: "10px 13px" }}>
              <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 9, fontWeight: 700, letterSpacing: "0.7px", textTransform: "uppercase" as const, color: "#1e4d35", marginBottom: 5 }}>
                Recommended Ask
              </div>
              <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 12, lineHeight: 1.6, color: "#3d5c3d" }}>
                {occurrence?.repair?.replacement ?? detector?.description}
              </div>
            </div>
          )}
          <button type="button" onClick={onClose} style={{
            flexShrink: 0, width: 30, height: 30, borderRadius: 7,
            border: "1px solid #e4dfd5", background: "none", color: "#a09890",
            cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center",
          }}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 3l8 8M11 3 3 11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* FIX 2: document body was Cormorant Garamond */}
        <div className={styles.contractScroll} style={{
          flex: 1, overflowY: "auto", padding: "28px 40px 48px",
          fontSize: 13.5, lineHeight: 1.85, color: "#3a3630",
          fontFamily: '"DM Sans", sans-serif',
        }}>
          <OverlayDocumentViewer
            documentText={documentText}
            findings={findings}
            sections={sections}
            activeFinding={finding}
          />
        </div>
      </aside>
    </>
  );
}

function DimensionTooltip({ label }: { label: string }) {
  const [visible, setVisible] = useState(false);
  const text = DIMENSION_INFO[label];
  if (!text) return null;
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }} onMouseEnter={() => setVisible(true)} onMouseLeave={() => setVisible(false)}>
      <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 13, height: 13, borderRadius: "50%", border: "1px solid #c8c0b0", color: "#9c9484", fontSize: 8, fontWeight: 700, cursor: "default", marginLeft: 5, lineHeight: 1, userSelect: "none", fontFamily: '"DM Sans", sans-serif' }}>i</span>
      {visible && (
        <span style={{ position: "absolute", bottom: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)", width: 260, background: "#18160f", color: "#f5f3ee", fontSize: 11.5, lineHeight: 1.7, padding: "12px 14px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.18)", zIndex: 50, pointerEvents: "none", fontFamily: '"DM Sans", sans-serif', fontWeight: 400 }}>
          {text}
          <span style={{ position: "absolute", top: "100%", left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderTop: "6px solid #18160f" }} />
        </span>
      )}
    </span>
  );
}

function DraftLanguageTooltip() {
  const [visible, setVisible] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }} onMouseEnter={() => setVisible(true)} onMouseLeave={() => setVisible(false)}>
      <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 13, height: 13, borderRadius: "50%", border: "1px solid #c8c0b0", color: "#9c9484", fontSize: 8, fontWeight: 700, cursor: "default", marginLeft: 6, lineHeight: 1, userSelect: "none", fontFamily: '"DM Sans", sans-serif' }}>i</span>
      {visible && (
        <span style={{ position: "absolute", bottom: "calc(100% + 8px)", left: "50%", transform: "translateX(-50%)", width: 280, background: "#18160f", color: "#f5f3ee", fontSize: 11.5, lineHeight: 1.7, padding: "12px 14px", borderRadius: 8, boxShadow: "0 4px 16px rgba(0,0,0,0.18)", zIndex: 50, pointerEvents: "none", fontFamily: '"DM Sans", sans-serif', fontWeight: 400 }}>
          <span style={{ display: "block", fontSize: 9, fontWeight: 700, letterSpacing: "0.8px", textTransform: "uppercase" as const, color: "#9a7c3a", marginBottom: 6 }}>Coming Soon</span>
          {DRAFT_LANGUAGE_COMING_SOON}
          <span style={{ position: "absolute", top: "100%", left: "50%", transform: "translateX(-50%)", width: 0, height: 0, borderLeft: "6px solid transparent", borderRight: "6px solid transparent", borderTop: "6px solid #18160f" }} />
        </span>
      )}
    </span>
  );
}

function FindingIcon({ category }: { category: string }) {
  const bg = category === "liability" ? "#fdf0e4" : category === "temporal" ? "#fdf0e4" : category === "structural" ? "#e6f0eb" : category === "obligation" ? "#fdf0e4" : "#f5f3ee";
  const icon = category === "liability" ? (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#8b4a0e" strokeWidth={1.8}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 019.9-1"/></svg>
  ) : category === "temporal" ? (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#8b4a0e" strokeWidth={1.8}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
  ) : category === "structural" ? (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#1e4d35" strokeWidth={1.8}><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
  ) : (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="#8b4a0e" strokeWidth={1.8}><path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/></svg>
  );
  return (
    <div style={{ width: 34, height: 34, borderRadius: 7, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{icon}</div>
  );
}

export default function FindingsList({
  findings,
  onFindingClick,
  score,
  documentText = "",
  sections = [],
}: {
  findings: ContractFinding[];
  onFindingClick: (finding: ContractFinding) => void;
  score?: { dimensions: { structural: number; obligation: number; temporal: number; liability: number; economic: number } };
  documentText?: string;
  sections?: Section[];
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [resolvedKeys, setResolvedKeys] = useState<Set<string>>(new Set());
  const [viewFinding, setViewFinding] = useState<ContractFinding | null>(null);

  const grouped = useMemo(() => {
    const sorted = [...findings].sort((a, b) => (SEV_ORDER[a.severity] ?? 9) - (SEV_ORDER[b.severity] ?? 9));
    return GROUPS.map((group) => ({ ...group, items: sorted.filter((f) => f.severity === group.key) })).filter((group) => group.items.length > 0);
  }, [findings]);

  const handleMarkResolved = (key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setResolvedKeys((prev) => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });
  };

  return (
    <div>
      {/* Score row */}
      {score && (
        <div style={{ display: "flex", gap: 0, marginBottom: 28, paddingBottom: 24, borderBottom: "1px solid #e2ddd4" }}>
          {(["Structural", "Obligation", "Temporal", "Liability", "Economic"] as const).map((label, i, arr) => {
            const value = score.dimensions[label.toLowerCase() as keyof typeof score.dimensions];
            const barColor = value >= 90 ? "#52a877" : value >= 75 ? "#c49a1a" : "#8b4a0e";
            const isLast = i === arr.length - 1;
            return (
              <div key={label} style={{ flex: 1, paddingRight: isLast ? 0 : 20, borderRight: isLast ? "none" : "1px solid #e2ddd4", marginRight: isLast ? 0 : 20 }}>
                <span style={{ display: "flex", alignItems: "center", fontSize: 9, fontWeight: 700, letterSpacing: "0.9px", textTransform: "uppercase" as const, color: "#9c9484", marginBottom: 6 }}>
                  {label}<DimensionTooltip label={label} />
                </span>
                {/* FIX 3: was Cormorant Garamond */}
                <span style={{ display: "block", fontFamily: '"DM Sans", sans-serif', fontSize: 24, fontWeight: 500, color: "#18160f", lineHeight: 1, marginBottom: 8 }}>{value}</span>
                <div style={{ height: 2, background: "#e2ddd4", borderRadius: 1, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${value}%`, background: barColor, borderRadius: 1 }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className={styles.contractScroll} style={{ display: "flex", flexDirection: "column", gap: 0 }}>
        {grouped.map((group, groupIndex) => (
          <div key={group.key} style={{ marginTop: groupIndex === 0 ? 0 : 28 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: group.dot, flexShrink: 0 }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.5px", textTransform: "uppercase" as const, color: group.color }}>{group.label}</span>
              <span style={{ fontSize: 11, color: "#9c9484" }}>{group.items.length} finding{group.items.length !== 1 ? "s" : ""}</span>
              <div style={{ flex: 1, height: 1, background: "#e2ddd4" }} />
            </div>

            {group.items.map((finding, index) => {
              const detector = CONTRACT_DETECTOR_MAP.get(finding.code);
              const occurrence = finding.occurrences[0];
              const key = `${finding.code}-${index}`;
              const isOpen = openKey === key;
              const isResolved = resolvedKeys.has(key);

              return (
                <div key={key} style={{ background: isResolved ? "#f5f3ee" : "#ffffff", border: `1px solid ${isResolved ? "#d4cfc6" : "#e2ddd4"}`, borderRadius: 8, marginBottom: 10, overflow: "hidden", boxShadow: isOpen && !isResolved ? "0 2px 10px rgba(0,0,0,0.05)" : "none", transition: "all 0.14s", opacity: isResolved ? 0.6 : 1 }}>
                  <div onClick={() => { if (isResolved) return; setOpenKey(isOpen ? null : key); onFindingClick(finding); }} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "16px 18px", cursor: isResolved ? "default" : "pointer" }}>
                    <FindingIcon category={finding.contractCategory} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.8px", textTransform: "uppercase" as const, color: "#9c9484", marginBottom: 4 }}>{finding.contractCategory} · {finding.code}</div>
                      <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 14, fontWeight: 600, color: "#18160f", marginBottom: 5, lineHeight: 1.35, textDecoration: isResolved ? "line-through" : "none" }}>{detector?.title ?? finding.code}</div>
                      {!isResolved && <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 12.5, color: "#5c5748", lineHeight: 1.6 }}>{finding.why}</div>}
                      {isResolved && <div style={{ fontSize: 11, color: "#52a877", fontWeight: 500 }}>✓ Marked as resolved</div>}
                    </div>
                    {!isResolved && (
                      <button type="button" aria-label={isOpen ? "Collapse" : "Expand"} style={{ width: 26, height: 26, borderRadius: "50%", border: `1px solid ${isOpen ? "#18160f" : "#e2ddd4"}`, background: isOpen ? "#18160f" : "#efece5", color: isOpen ? "white" : "#9c9484", fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, marginTop: 2, transform: isOpen ? "rotate(45deg)" : "none", transition: "all 0.14s", pointerEvents: "none" }}>+</button>
                    )}
                  </div>

                  {isOpen && !isResolved && (
                    <div style={{ borderTop: "1px solid #e2ddd4", background: "#f5f3ee" }}>
                      <div style={{ padding: "18px 20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        <div>
                          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#9c9484", marginBottom: 8 }}>What the contract says</div>
                          {occurrence?.text && (
                            <div style={{ fontFamily: '"DM Sans", sans-serif', fontStyle: "italic", fontSize: 12.5, color: "#5c5748", background: "#eeeae3", padding: "9px 13px", borderRadius: 5, marginBottom: 10, lineHeight: 1.6 }}>
                              &ldquo;{occurrence.text}&rdquo;
                            </div>
                          )}
                          <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 12.5, color: "#5c5748", lineHeight: 1.65 }}>{finding.why}</div>
                        </div>
                        <div>
                          <div style={{ background: "#e6f0eb", borderRadius: 6, padding: "12px 14px" }}>
                            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.6px", textTransform: "uppercase" as const, color: "#1e4d35", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                              <span style={{ width: 7, height: 7, background: "#1e4d35", clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)", flexShrink: 0 }} />
                              Negotiation Position
                            </div>
                            <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 12.5, fontWeight: 600, color: "#18160f", lineHeight: 1.4 }}>
                              {occurrence?.repair?.replacement ?? detector?.description ?? "Review and negotiate this provision to align with standard market terms."}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 7, padding: "0 18px 16px" }}>
                        <button type="button" onClick={(e) => handleMarkResolved(key, e)} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 13px", borderRadius: 5, background: "#e6f0eb", border: "1px solid #c8ddc8", fontSize: 12, fontWeight: 500, color: "#1e4d35", cursor: "pointer", fontFamily: '"DM Sans", sans-serif' }}>✓ Mark Resolved</button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); setViewFinding(finding); }} style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 13px", borderRadius: 5, background: "#ffffff", border: "1px solid #e2ddd4", fontSize: 12, fontWeight: 500, color: "#5c5748", cursor: "pointer", fontFamily: '"DM Sans", sans-serif' }}>→ View in Contract</button>
                        <div style={{ display: "flex", alignItems: "center" }}>
                          <button type="button" disabled style={{ display: "flex", alignItems: "center", gap: 5, padding: "7px 13px", borderRadius: 5, background: "#f0ede8", border: "1px solid #e2ddd4", fontSize: 12, fontWeight: 500, color: "#b8b0a4", cursor: "not-allowed", fontFamily: '"DM Sans", sans-serif' }}>✎ Draft Language</button>
                          <DraftLanguageTooltip />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {viewFinding && (
        <ViewInContractOverlay
          finding={viewFinding}
          documentText={documentText}
          findings={findings}
          sections={sections}
          onClose={() => setViewFinding(null)}
        />
      )}
    </div>
  );
}