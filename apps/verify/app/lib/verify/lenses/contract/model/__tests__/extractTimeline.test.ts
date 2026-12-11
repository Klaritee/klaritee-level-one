import { extractTimeline } from "../extractTimeline";
import type { Section } from "../../types";

function makeSection(bodyText: string, id = "section-1"): Section {
  return {
    id,
    number: "1",
    title: "Test",
    level: 1,
    parentId: null,
    bodyText,
    sourceSpan: { start: 0, end: bodyText.length, text: bodyText },
  };
}

describe("extractTimeline", () => {
  it("captures absolute dates", () => {
    const section = makeSection(
      "The Effective Date of this Agreement is January 1, 2025."
    );
    const events = extractTimeline([section]);
    expect(events.length).toBeGreaterThanOrEqual(1);
    const dateEvent = events.find((e) => e.date === "January 1, 2025");
    expect(dateEvent).toBeDefined();
    expect(dateEvent!.isRelative).toBe(false);
  });

  it("captures relative times", () => {
    const section = makeSection(
      "The Vendor shall deliver within 30 days of signing."
    );
    const events = extractTimeline([section]);
    const relEvent = events.find((e) => e.isRelative);
    expect(relEvent).toBeDefined();
    expect(relEvent!.timeReference).toMatch(/within 30 days/i);
  });

  it("captures auto-renewal language", () => {
    const section = makeSection(
      "This Agreement shall automatically renew for successive one-year terms unless notice is provided."
    );
    const events = extractTimeline([section]);
    const renewal = events.find((e) => e.type === "renewal");
    expect(renewal).toBeDefined();
  });
});
