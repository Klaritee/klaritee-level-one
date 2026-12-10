"use client";

import React, { useEffect, useRef } from "react";
import type { ContractFinding, Section } from "@/app/lib/verify/lenses/contract/types";

type Props = {
  findings: ContractFinding[];
  sections: Section[];
  onSectionClick?: (sectionIndex: number) => void;
};

const SEV_ORDER = ["CRITICAL", "HIGH", "MED", "LOW"];

const BAR_STYLES: Record<string, { gradient: string; label: string }> = {
  CRITICAL: {
    gradient: "linear-gradient(90deg, #7a1f2e, #c4324a)",
    label: "Critical",
  },
  HIGH: {
    gradient: "linear-gradient(90deg, #8b4a0e, #d4832a)",
    label: "High",
  },
  MED: {
    gradient: "linear-gradient(90deg, #c49a1a, #e8b84b)",
    label: "Med",
  },
  LOW: {
    gradient: "linear-gradient(90deg, #6aaa86, #52a877)",
    label: "Low",
  },
};

function findingsInSection(section: Section, findings: ContractFinding[]) {
  return findings.filter((f) =>
    f.occurrences.some(
      (o) => o.start >= section.sourceSpan.start && o.start <= section.sourceSpan.end
    )
  );
}

function highestSeverity(sectionFindings: ContractFinding[]): string | null {
  if (sectionFindings.length === 0) return null;
  for (const sev of SEV_ORDER) {
    if (sectionFindings.some((f) => f.severity === sev)) return sev;
  }
  return null;
}

function sectionDisplayName(section: Section): string {
  const num = section.number ?? "";
  const title = section.title ?? "";
  if (num && title) return `${num} ${title}`;
  return title || num || section.id;
}

export default function RiskHeatmap({ findings, sections, onSectionClick }: Props) {
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Sort sections by finding count desc, show only those with findings first, then rest
  const sectionData = sections.map((section, idx) => {
    const sf = findingsInSection(section, findings);
    const highest = highestSeverity(sf);
    return { section, idx, count: sf.length, highest };
  });

  const withFindings = sectionData.filter((s) => s.count > 0)
    .sort((a, b) => {
      const ai = SEV_ORDER.indexOf(a.highest ?? "LOW");
      const bi = SEV_ORDER.indexOf(b.highest ?? "LOW");
      return ai - bi;
    });

  const withoutFindings = sectionData.filter((s) => s.count === 0).slice(0, 3);
  const rows = [...withFindings, ...withoutFindings];

  // Animate bars on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      rowRefs.current.forEach((ref) => {
        if (ref) ref.style.width = ref.dataset.targetWidth ?? "0%";
      });
    }, 100);
    return () => clearTimeout(timer);
  }, [findings, sections]);

  if (rows.length === 0) {
    return (
      <div style={{ fontSize: 12, color: "#9c9484", fontFamily: '"DM Sans", sans-serif' }}>
        No sections detected.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {rows.map(({ section, idx, count, highest }) => {
        const barStyle = highest ? BAR_STYLES[highest] : null;
        // Width based on severity: CRITICAL=88%, HIGH=72%, MED=38%, LOW=18%, clear=8%
        const targetW = highest === "CRITICAL" ? "88%"
          : highest === "HIGH" ? "72%"
          : highest === "MED" ? "38%"
          : highest === "LOW" ? "18%"
          : "8%";

        return (
          <div
            key={section.id}
            onClick={() => onSectionClick?.(idx)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              cursor: onSectionClick ? "pointer" : "default",
            }}
          >
            {/* Section label */}
            <div style={{
              fontSize: 11,
              color: "#5c5748",
              fontWeight: 500,
              minWidth: 160,
              maxWidth: 160,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              flexShrink: 0,
              fontFamily: '"DM Sans", sans-serif',
            }}
              title={sectionDisplayName(section)}
            >
              {sectionDisplayName(section)}
            </div>

            {/* Bar */}
            <div style={{
              flex: 1,
              height: 22,
              background: "#f5f3ee",
              borderRadius: 4,
              overflow: "hidden",
            }}>
              <div
                ref={(el) => { rowRefs.current[idx] = el; }}
                data-target-width={barStyle ? targetW : "8%"}
                style={{
                  height: "100%",
                  borderRadius: 4,
                  width: "0%",
                  transition: "width 1.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  background: barStyle
                    ? barStyle.gradient
                    : "rgba(30,77,53,0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  paddingRight: 8,
                }}
              >
                {barStyle && (
                  <span style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: "white",
                    letterSpacing: "0.4px",
                    textTransform: "uppercase" as const,
                    fontFamily: '"DM Sans", sans-serif',
                    whiteSpace: "nowrap",
                  }}>
                    {barStyle.label}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}