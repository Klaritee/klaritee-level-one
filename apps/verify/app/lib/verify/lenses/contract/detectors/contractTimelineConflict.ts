// CONTRACT_TIMELINE_CONFLICT
// Compare timeline events. If two reference the same subject with
// different timeframes, or a deadline appears before its dependency, flag.

import type { ContractModel, ContractFinding } from "../types";

function extractDays(ref: string): number | null {
  const m = ref.match(/(\d+)\s*(?:days?|business\s+days?)/i);
  return m ? parseInt(m[1], 10) : null;
}

export function detectTimelineConflict(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < model.timelineEvents.length; i++) {
    for (let j = i + 1; j < model.timelineEvents.length; j++) {
      const a = model.timelineEvents[i];
      const b = model.timelineEvents[j];

      // Same type with different timeframes
      if (a.type === b.type && a.type !== "other") {
        const aDays = extractDays(a.timeReference);
        const bDays = extractDays(b.timeReference);
        if (aDays !== null && bDays !== null && aDays !== bDays) {
          const key = `${a.id}-${b.id}`;
          if (seen.has(key)) continue;
          seen.add(key);

          findings.push({
            code: "CONTRACT_TIMELINE_CONFLICT",
            severity: "HIGH",
            severity_raw: 7,
            why: `Conflicting timelines for ${a.type}: "${a.timeReference}" vs "${b.timeReference}".`,
            evidence: [a.description, b.description],
            tags: ["temporal", "conflict"],
            occurrences: [
              {
                id: `timeline-conflict-${a.id}`,
                start: a.sourceSpan.start,
                end: a.sourceSpan.end,
                text: a.sourceSpan.text,
              },
              {
                id: `timeline-conflict-${b.id}`,
                start: b.sourceSpan.start,
                end: b.sourceSpan.end,
                text: b.sourceSpan.text,
              },
            ],
            contractCategory: "temporal",
          });
        }
      }

      // Check dependency ordering
      if (b.dependsOn && a.label.toLowerCase().includes(b.dependsOn.toLowerCase())) {
        // b depends on a, but if b comes before a in the document
        if (b.sourceSpan.start < a.sourceSpan.start) {
          const key = `dep-${b.id}-${a.id}`;
          if (seen.has(key)) continue;
          seen.add(key);

          findings.push({
            code: "CONTRACT_TIMELINE_CONFLICT",
            severity: "HIGH",
            severity_raw: 7,
            why: `Timeline dependency issue: "${b.label}" depends on "${a.label}" but appears before it in the document.`,
            evidence: [b.description, a.description],
            tags: ["temporal", "dependency"],
            occurrences: [
              {
                id: `dep-conflict-${b.id}`,
                start: b.sourceSpan.start,
                end: b.sourceSpan.end,
                text: b.sourceSpan.text,
              },
            ],
            contractCategory: "temporal",
          });
        }
      }
    }
  }

  return findings;
}
