// CONTRACT_NOTICE_WINDOW_CONFLICT
// Find notice period requirements. If notice windows are inconsistent
// with the timelines they govern, flag as HIGH.

import type { ContractModel, ContractFinding } from "../types";

function extractDays(text: string): number | null {
  const m = text.match(/(\d+)\s*(?:days?|business\s+days?)/i);
  if (m) return parseInt(m[1], 10);
  const months = text.match(/(\d+)\s*months?/i);
  if (months) return parseInt(months[1], 10) * 30;
  return null;
}

export function detectNoticeWindowConflict(
  model: ContractModel
): ContractFinding[] {
  const findings: ContractFinding[] = [];

  // Find notice obligations
  const noticeObls = model.obligations.filter((o) =>
    /\bnotice\b/i.test(o.description)
  );

  // Find renewal/termination timeline events
  const periodEvents = model.timelineEvents.filter(
    (e) => e.type === "renewal" || e.type === "termination_window"
  );

  for (const notice of noticeObls) {
    const noticeDays = extractDays(notice.description);
    if (noticeDays === null) continue;

    for (const period of periodEvents) {
      const periodDays = extractDays(period.timeReference);
      if (periodDays === null) continue;

      // Notice window longer than the period it governs
      if (noticeDays > periodDays) {
        findings.push({
          code: "CONTRACT_NOTICE_WINDOW_CONFLICT",
          severity: "HIGH",
          severity_raw: 7,
          why: `Notice period (${noticeDays} days) exceeds the ${period.type.replace(/_/g, " ")} window (${periodDays} days) it governs.`,
          evidence: [notice.description, period.description],
          tags: ["temporal", "notice"],
          occurrences: [
            {
              id: `notice-conflict-${notice.id}`,
              start: notice.sourceSpan.start,
              end: notice.sourceSpan.end,
              text: notice.sourceSpan.text,
            },
          ],
          contractCategory: "temporal",
        });
      }
    }
  }

  return findings;
}
