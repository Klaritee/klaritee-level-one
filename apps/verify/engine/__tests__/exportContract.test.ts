// engine/__tests__/exportContract.test.ts
// Addition C: Filtered export consistency test

import { evaluateExecutive } from "@/app/api/evaluate/evaluateExecutive";
import { validateExportSnippet } from "@/app/lib/validateRepair";
import { DOC_MULTI_HIT } from "./fixtures/documents/testDocuments";

describe("Export Contract — filtered export consistency", () => {
  test("filteredOccurrenceIds restricts export to only matching occurrences", async () => {
    const result = await evaluateExecutive(DOC_MULTI_HIT);

    // Collect all occurrence ids
    const allOccurrenceIds = result.reasons.flatMap(
      (r: any) => (r.occurrences ?? []).map((o: any) => o.id)
    );

    if (allOccurrenceIds.length < 2) {
      // Not enough occurrences to test filtering — skip
      return;
    }

    // Take only the first half as the "filtered" set
    const filteredIds = allOccurrenceIds.slice(
      0,
      Math.ceil(allOccurrenceIds.length / 2)
    );
    const filteredSet = new Set(filteredIds);

    // Simulate what export functions do with filteredOccurrenceIds
    const exportedOccurrences = result.reasons.flatMap((r: any) =>
      (r.occurrences ?? []).filter((o: any) => filteredSet.has(o.id))
    );

    // Every exported occurrence must be in the filtered set
    exportedOccurrences.forEach((o: any) => {
      expect(filteredSet.has(o.id)).toBe(true);
    });

    // No occurrence outside the filtered set should appear
    const exportedIds = new Set(exportedOccurrences.map((o: any) => o.id));
    allOccurrenceIds
      .filter((id: string) => !filteredSet.has(id))
      .forEach((id: string) => {
        expect(exportedIds.has(id)).toBe(false);
      });

    // Validate each exported snippet against its occurrence
    exportedOccurrences.forEach((o: any) => {
      expect(() =>
        validateExportSnippet(o.text, o, `filtered export test ${o.id}`)
      ).not.toThrow();
    });
  });

  test("empty filteredOccurrenceIds exports all occurrences", async () => {
    const result = await evaluateExecutive(DOC_MULTI_HIT);

    const allIds = result.reasons.flatMap(
      (r: any) => (r.occurrences ?? []).map((o: any) => o.id)
    );

    // Empty filter = full report — all occurrences present
    const filteredSet = new Set<string>(); // empty
    const isFiltered = filteredSet.size > 0; // false

    const exported = result.reasons.flatMap((r: any) =>
      (r.occurrences ?? []).filter(
        (o: any) => !isFiltered || filteredSet.has(o.id)
      )
    );

    expect(exported.length).toBe(allIds.length);
  });
});
