// app/lib/verify/lenses/contract/model/extractTimeline.ts
// Deterministic timeline event extractor — no LLM calls.

import type { Section, TimelineEvent } from "../types";

const ABSOLUTE_DATE =
  /\b((?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})\b/gi;

const RELATIVE_TIME =
  /\b(within\s+\d+\s+(?:days?|months?|years?|business\s+days?)|no\s+later\s+than\s+\d+\s+(?:days?|months?|years?)\s+(?:after|before|from|of)|prior\s+to\s+[^,.]+)\b/gi;

const NAMED_EVENT =
  /\b(Effective\s+Date|Closing\s+Date|Closing|Execution\s+Date|Execution|Termination\s+Date|Commencement\s+Date|Expiration\s+Date)\b/gi;

const AUTO_RENEWAL =
  /\b(automatically\s+renew|auto-?renew|shall\s+renew\s+automatically|unless\s+(?:written\s+)?notice\s+is\s+(?:provided|given))\b/gi;

type EventType = TimelineEvent["type"];

function classifyEvent(text: string): EventType {
  const lower = text.toLowerCase();
  if (/effective\s+date|commencement/i.test(lower)) return "effective_date";
  if (/termination|expiration/i.test(lower)) return "expiration";
  if (/renew|auto-?renew/i.test(lower)) return "renewal";
  if (/notice/i.test(lower)) return "notice_deadline";
  if (/closing|execution/i.test(lower)) return "milestone";
  return "other";
}

export function extractTimeline(sections: Section[]): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  let counter = 0;

  for (const section of sections) {
    const text = section.bodyText;
    if (!text) continue;

    const headingLen =
      section.sourceSpan.text.length - section.bodyText.length;

    // Absolute dates
    ABSOLUTE_DATE.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = ABSOLUTE_DATE.exec(text)) !== null) {
      counter++;
      const absStart = section.sourceSpan.start + headingLen + m.index;
      // Get surrounding sentence for context
      const sentenceStart = text.lastIndexOf(".", m.index - 1) + 1;
      const sentenceEnd = text.indexOf(".", m.index + m[0].length);
      const context = text
        .slice(sentenceStart, sentenceEnd > 0 ? sentenceEnd + 1 : undefined)
        .trim();

      events.push({
        id: `timeline-${counter}`,
        type: classifyEvent(context),
        label: m[1],
        date: m[1],
        timeReference: m[1],
        isRelative: false,
        description: context,
        dependsOn: null,
        relativeToEvent: null,
        sourceSpan: {
          start: absStart,
          end: absStart + m[0].length,
          text: m[0],
        },
      });
    }

    // Relative times
    RELATIVE_TIME.lastIndex = 0;
    while ((m = RELATIVE_TIME.exec(text)) !== null) {
      counter++;
      const absStart = section.sourceSpan.start + headingLen + m.index;
      const sentenceStart = text.lastIndexOf(".", m.index - 1) + 1;
      const sentenceEnd = text.indexOf(".", m.index + m[0].length);
      const context = text
        .slice(sentenceStart, sentenceEnd > 0 ? sentenceEnd + 1 : undefined)
        .trim();

      // Try to find what this is relative to
      const afterMatch = context.match(
        /after\s+(the\s+)?(\w[\w\s]*?)(?:\.|,|$)/i
      );
      const dependsOn = afterMatch ? afterMatch[2].trim() : null;

      events.push({
        id: `timeline-${counter}`,
        type: classifyEvent(context),
        label: m[1].trim(),
        date: null,
        timeReference: m[1].trim(),
        isRelative: true,
        description: context,
        dependsOn,
        relativeToEvent: dependsOn,
        sourceSpan: {
          start: absStart,
          end: absStart + m[0].length,
          text: m[0],
        },
      });
    }

    // Named events (only if not already captured via date patterns)
    NAMED_EVENT.lastIndex = 0;
    while ((m = NAMED_EVENT.exec(text)) !== null) {
      const absStart = section.sourceSpan.start + headingLen + m.index;
      // Skip if we already have an event at this position
      if (events.some((e) => Math.abs(e.sourceSpan.start - absStart) < 5))
        continue;

      counter++;
      const sentenceStart = text.lastIndexOf(".", m.index - 1) + 1;
      const sentenceEnd = text.indexOf(".", m.index + m[0].length);
      const context = text
        .slice(sentenceStart, sentenceEnd > 0 ? sentenceEnd + 1 : undefined)
        .trim();

      events.push({
        id: `timeline-${counter}`,
        type: classifyEvent(m[1]),
        label: m[1].trim(),
        date: null,
        timeReference: m[1].trim(),
        isRelative: false,
        description: context,
        dependsOn: null,
        relativeToEvent: null,
        sourceSpan: {
          start: absStart,
          end: absStart + m[0].length,
          text: m[0],
        },
      });
    }

    // Auto-renewal language
    AUTO_RENEWAL.lastIndex = 0;
    while ((m = AUTO_RENEWAL.exec(text)) !== null) {
      const absStart = section.sourceSpan.start + headingLen + m.index;
      if (events.some((e) => Math.abs(e.sourceSpan.start - absStart) < 5))
        continue;

      counter++;
      const sentenceStart = text.lastIndexOf(".", m.index - 1) + 1;
      const sentenceEnd = text.indexOf(".", m.index + m[0].length);
      const context = text
        .slice(sentenceStart, sentenceEnd > 0 ? sentenceEnd + 1 : undefined)
        .trim();

      events.push({
        id: `timeline-${counter}`,
        type: "renewal",
        label: "Auto-Renewal",
        date: null,
        timeReference: m[1].trim(),
        isRelative: false,
        description: context,
        dependsOn: null,
        relativeToEvent: null,
        sourceSpan: {
          start: absStart,
          end: absStart + m[0].length,
          text: m[0],
        },
      });
    }
  }

  return events;
}
