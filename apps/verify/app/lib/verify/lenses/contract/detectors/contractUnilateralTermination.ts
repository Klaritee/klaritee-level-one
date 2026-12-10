// CONTRACT_UNILATERAL_TERMINATION_POWER
// Compare section-level termination rights, including may-terminate rights.

import type { ContractFinding, ContractModel } from "../types";

const CONVENIENCE_TERMINATION =
  /\b(for\s+convenience|at\s+any\s+time|without\s+cause|for\s+any\s+reason|with\s+or\s+without\s+cause)\b/i;
const BREACH_ONLY =
  /\b(only\s+for|for\s+cause|material\s+breach|uncured\s+breach|breach\s+of)\b/i;
const CURE_PERIOD = /\b(\d{1,3})-day\s+cure|cure\s+period|subject\s+to\s+a\s+\d{1,3}-day\s+cure\b/i;
const TERMINATION_VERB = /\bterminate\b/i;

function actorMentions(model: ContractModel): string[] {
  const names = model.parties.flatMap((party) => [party.name, ...party.aliases]).filter(Boolean);
  const defaults = ["provider", "client", "vendor", "customer", "employer", "employee", "licensor", "licensee", "buyer", "seller"];
  return [...new Set([...names, ...defaults].map((name) => name.toLowerCase()))];
}

export function detectUnilateralTermination(model: ContractModel): ContractFinding[] {
  const sections = model.sections.filter((section) => TERMINATION_VERB.test(section.bodyText));
  if (sections.length === 0) return [];

  const actors = actorMentions(model);
  const rightsByActor = new Map<string, string[]>();

  for (const section of sections) {
    const sentences = section.bodyText.match(/[^.!?]+[.!?]+/g) || [section.bodyText];
    for (const sentence of sentences) {
      if (!TERMINATION_VERB.test(sentence)) continue;
      for (const actor of actors) {
        if (sentence.toLowerCase().includes(actor) && !rightsByActor.has(actor)) {
          rightsByActor.set(actor, []);
        }
        if (sentence.toLowerCase().includes(actor)) {
          rightsByActor.get(actor)!.push(sentence.trim());
        }
      }
    }
  }

  const parties = [...rightsByActor.keys()].filter((actor) => rightsByActor.get(actor)?.length);
  for (let i = 0; i < parties.length; i++) {
    for (let j = i + 1; j < parties.length; j++) {
      const aText = rightsByActor.get(parties[i])!.join(" ");
      const bText = rightsByActor.get(parties[j])!.join(" ");
      const aConvenience = CONVENIENCE_TERMINATION.test(aText);
      const bConvenience = CONVENIENCE_TERMINATION.test(bText);
      const aRestricted = BREACH_ONLY.test(aText) || CURE_PERIOD.test(aText);
      const bRestricted = BREACH_ONLY.test(bText) || CURE_PERIOD.test(bText);

      if ((aConvenience && bRestricted) || (bConvenience && aRestricted)) {
        const advantaged = aConvenience ? parties[i] : parties[j];
        const restricted = aConvenience ? parties[j] : parties[i];
        const anchorSection = sections.find((section) => section.bodyText.toLowerCase().includes(advantaged)) ?? sections[0];
        const idx = anchorSection.bodyText.toLowerCase().indexOf("terminate");
        const headingLen = anchorSection.sourceSpan.text.length - anchorSection.bodyText.length;
        const absStart = anchorSection.sourceSpan.start + headingLen + Math.max(0, idx);
        return [{
          code: "CONTRACT_UNILATERAL_TERMINATION_POWER",
          severity: CURE_PERIOD.test(aText + " " + bText) ? "CRITICAL" : "HIGH",
          severity_raw: CURE_PERIOD.test(aText + " " + bText) ? 9 : 7,
          why: `${advantaged} has broader termination rights while ${restricted} is constrained to breach-only or cure-period exit mechanics.`,
          evidence: [aText.slice(0, 220), bText.slice(0, 220)],
          tags: ["obligation", "termination"],
          occurrences: [{
            id: `unilateral-termination-${advantaged}`,
            start: absStart,
            end: absStart + 90,
            text: anchorSection.bodyText.slice(Math.max(0, idx), Math.min(anchorSection.bodyText.length, idx + 120)).trim(),
          }],
          contractCategory: "obligation",
        }];
      }
    }
  }

  return [];
}
