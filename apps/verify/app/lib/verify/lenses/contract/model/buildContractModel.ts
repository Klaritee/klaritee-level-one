// app/lib/verify/lenses/contract/model/buildContractModel.ts
// Assembles the full ContractModel from a raw contract string.

import type { ContractModel } from "../types";
import { extractSections } from "./extractSections";
import { extractDefinitions } from "./extractDefinitions";
import { extractParties } from "./extractParties";
import { extractObligations } from "./extractObligations";
import { extractTimeline } from "./extractTimeline";
import { extractEconomics } from "./extractEconomics";
import { extractReferences } from "./extractReferences";

export function buildContractModel(raw: string): ContractModel {
  const sections = extractSections(raw);
  const definitions = extractDefinitions(sections);
  const parties = extractParties(raw, sections, definitions);
  const obligations = extractObligations(sections, definitions, parties);
  const timelineEvents = extractTimeline(sections);
  const economics = extractEconomics(sections);
  const crossReferences = extractReferences(raw, sections);

  if (process.env.NODE_ENV === "development") {
    console.log("[ContractModel] Extraction counts:", {
      parties: parties.length,
      sections: sections.length,
      definitions: definitions.length,
      obligations: obligations.length,
      timelineEvents: timelineEvents.length,
      economics: economics.length,
      crossReferences: crossReferences.length,
    });
  }

  return {
    parties,
    sections,
    definitions,
    obligations,
    rights: [],
    remedies: [],
    economics,
    timelineEvents,
    crossReferences,
  };
}
