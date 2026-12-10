import type { ContractFinding, Section } from "@/app/lib/verify/lenses/contract/types";

export type HighlightSpan = {
  start: number;
  end: number;
  severity: string;
  finding: ContractFinding;
};

const SEV_PRIORITY: Record<string, number> = { CRITICAL: 4, HIGH: 3, MED: 2, LOW: 1 };

export function resolveSectionIndexForStart(sections: Section[], start?: number): number | undefined {
  if (typeof start !== "number") return undefined;
  const idx = sections.findIndex((section) => start >= section.sourceSpan.start && start <= section.sourceSpan.end);
  return idx >= 0 ? idx : undefined;
}

export function resolveSectionIndexForFinding(sections: Section[], finding: ContractFinding): number | undefined {
  return resolveSectionIndexForStart(sections, finding.occurrences[0]?.start);
}

export function buildHighlightMap(findings: ContractFinding[]): HighlightSpan[] {
  const spans: HighlightSpan[] = [];
  for (const finding of findings) {
    for (const occurrence of finding.occurrences) {
      if (occurrence.start >= 0 && occurrence.end > occurrence.start) {
        spans.push({ start: occurrence.start, end: occurrence.end, severity: finding.severity, finding });
      }
    }
  }

  spans.sort((a, b) => a.start - b.start || (SEV_PRIORITY[b.severity] || 0) - (SEV_PRIORITY[a.severity] || 0));
  return spans;
}
