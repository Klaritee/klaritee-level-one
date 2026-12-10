// CONTRACT_PERFORMANCE_METRIC_VOID (Super)
// Performance promises exist but no SLA, benchmark, uptime percentage,
// or measurable acceptance criterion is defined.

import type { ContractModel, ContractFinding } from "../types";

const PERFORMANCE_PROMISE =
  /\b(perform|service\s+level|quality|standard\s+of\s+care|professional\s+manner|commercially\s+reasonable|best\s+efforts)\b/i;

const MEASURABLE_METRIC =
  /\b(SLA|service\s+level\s+agreement|\d+(?:\.\d+)?%|uptime|availability|benchmark|KPI|key\s+performance|acceptance\s+criter|response\s+time\s+of\s+\d|within\s+\d+\s+(?:hours?|minutes?))\b/i;

export function detectPerformanceMetricVoid(model: ContractModel): ContractFinding[] {
  const allText = model.sections.map((s) => s.bodyText).join(" ");

  if (!PERFORMANCE_PROMISE.test(allText)) return [];
  if (MEASURABLE_METRIC.test(allText)) return [];

  const section = model.sections.find((s) =>
    PERFORMANCE_PROMISE.test(s.bodyText)
  );
  if (!section) return [];

  const idx = section.bodyText.search(PERFORMANCE_PROMISE);
  const headingLen = section.sourceSpan.text.length - section.bodyText.length;
  const absStart = section.sourceSpan.start + headingLen + Math.max(0, idx);

  return [{
    code: "CONTRACT_PERFORMANCE_METRIC_VOID",
    severity: "HIGH",
    severity_raw: 7,
    why: "Performance or service promises exist but no measurable SLA, benchmark, or acceptance criterion is defined.",
    evidence: [section.bodyText.slice(Math.max(0, idx - 20), Math.min(section.bodyText.length, idx + 100))],
    tags: ["super", "obligation", "metric"],
    occurrences: [{
      id: `perf-metric-void-${section.id}`,
      start: absStart,
      end: absStart + 40,
      text: section.bodyText.slice(idx, Math.min(section.bodyText.length, idx + 60)).trim(),
    }],
    contractCategory: "super",
  }];
}
