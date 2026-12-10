// app/lib/verify/lenses/contract/model/extractParties.ts
// Deterministic party extractor — no LLM calls.
// Detects parties from:
//   1. Preamble parenthetical patterns: ("Vendor"), ("the Customer")
//   2. Definitions section: "Vendor" means ..., "Customer" means ...
//   3. Between/among pattern: between X and Y
//   4. Fallback: most frequent capitalized role nouns used as sentence subjects

import type { Section, Definition, Party } from "../types";

// ─── ROLE CLASSIFICATION ────────────────────────────────────────

const PARTY_A_ROLES = new Set([
  "vendor", "supplier", "provider", "contractor", "consultant",
  "licensor", "seller", "lessor", "lender", "employer",
]);

const PARTY_B_ROLES = new Set([
  "customer", "client", "buyer", "purchaser", "licensee",
  "lessee", "borrower", "employee", "recipient",
]);

function classifyRole(name: string): Party["role"] {
  const lower = name.toLowerCase();
  for (const role of PARTY_A_ROLES) {
    if (lower.includes(role)) return "party_a";
  }
  for (const role of PARTY_B_ROLES) {
    if (lower.includes(role)) return "party_b";
  }
  return "party_a"; // default first-encountered to party_a
}

// ─── PATTERN 1: Preamble parenthetical ─────────────────────────
// Matches: Acme Corp ("Vendor"), Beta Inc (the "Customer"), etc.

const PREAMBLE_PATTERN =
  /([A-Z][A-Za-z&.,\s]{1,60}?)\s*\(\s*(?:the\s+)?["\u201C]([^"\u201D]+)["\u201D]\s*\)/g;

function extractFromPreamble(raw: string): Party[] {
  const parties: Party[] = [];
  // Only search first 2000 chars (preamble/recitals)
  const preamble = raw.slice(0, 2000);

  let m: RegExpExecArray | null;
  PREAMBLE_PATTERN.lastIndex = 0;
  while ((m = PREAMBLE_PATTERN.exec(preamble)) !== null) {
    const fullName = m[1].trim();
    const shortForm = m[2].trim();
    // Skip if shortForm is a generic term like "Agreement" or "Effective Date"
    if (/^(agreement|effective\s+date|term|services?)$/i.test(shortForm)) continue;

    const role = parties.length === 0 && classifyRole(shortForm) === "party_a"
      ? "party_a"
      : parties.some(p => p.role === "party_a") ? "party_b" : classifyRole(shortForm);

    parties.push({
      name: fullName,
      role,
      aliases: [shortForm, fullName],
      sourceSpan: { start: m.index, end: m.index + m[0].length, text: m[0] },
    });
  }

  return parties;
}

// ─── PATTERN 2: Definitions section ────────────────────────────
// Matches: "Vendor" means Acme Corp, "Customer" means Beta Inc

function extractFromDefinitions(definitions: Definition[]): Party[] {
  const parties: Party[] = [];

  for (const def of definitions) {
    const term = def.term;
    const lower = term.toLowerCase();
    const isPartyTerm = PARTY_A_ROLES.has(lower) || PARTY_B_ROLES.has(lower) ||
      /^party\s+[a-z]$/i.test(term);

    if (!isPartyTerm) continue;

    // Extract the name from the meaning
    const nameMatch = def.meaning.match(/^([A-Z][A-Za-z&.,\s]{1,60}?)(?:\.|,|\s+a\s+|\s+an?\s+|\s+organized)/);
    const name = nameMatch ? nameMatch[1].trim() : term;

    parties.push({
      name,
      role: classifyRole(term),
      aliases: [term, name],
      sourceSpan: def.sourceSpan,
    });
  }

  return parties;
}

// ─── PATTERN 3: Between/among pattern ──────────────────────────
// Matches: "between Acme Corp and Beta Inc"

const BETWEEN_PATTERN =
  /\bbetween\s+([A-Z][A-Za-z&.,\s]{1,80}?)\s+(?:and|&)\s+([A-Z][A-Za-z&.,\s]{1,80}?)(?:\s*[.(,])/gi;

function extractFromBetween(raw: string): Party[] {
  const parties: Party[] = [];
  const preamble = raw.slice(0, 2000);

  let m: RegExpExecArray | null;
  BETWEEN_PATTERN.lastIndex = 0;
  while ((m = BETWEEN_PATTERN.exec(preamble)) !== null) {
    const name1 = m[1].trim().replace(/,\s*$/, "");
    const name2 = m[2].trim().replace(/,\s*$/, "");

    if (name1.length > 2 && !parties.some(p => p.name === name1)) {
      parties.push({
        name: name1,
        role: "party_a",
        aliases: [name1],
        sourceSpan: { start: m.index, end: m.index + m[0].length, text: m[0] },
      });
    }
    if (name2.length > 2 && !parties.some(p => p.name === name2)) {
      parties.push({
        name: name2,
        role: "party_b",
        aliases: [name2],
        sourceSpan: { start: m.index, end: m.index + m[0].length, text: m[0] },
      });
    }
    break; // Only match the first between clause
  }

  return parties;
}

// ─── PATTERN 4: Frequent actor fallback ────────────────────────
// Count capitalized role nouns appearing as obligation subjects

const ROLE_NOUNS =
  /\b(Vendor|Supplier|Provider|Contractor|Consultant|Licensor|Seller|Lessor|Lender|Employer|Customer|Client|Buyer|Purchaser|Licensee|Lessee|Borrower|Employee|Recipient|Company|Corporation|Firm)\b/g;

function extractFromFrequency(raw: string): Party[] {
  const counts = new Map<string, number>();
  let m: RegExpExecArray | null;
  ROLE_NOUNS.lastIndex = 0;
  while ((m = ROLE_NOUNS.exec(raw)) !== null) {
    const word = m[1];
    counts.set(word, (counts.get(word) || 0) + 1);
  }

  // Sort by frequency, take top 2
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const parties: Party[] = [];

  for (const [name] of sorted.slice(0, 2)) {
    if (name.length < 3) continue;
    const role = classifyRole(name);
    // Avoid duplicate roles — if party_a already found, assign party_b
    const assignedRole = parties.some(p => p.role === role)
      ? (role === "party_a" ? "party_b" : "party_a")
      : role;

    parties.push({
      name,
      role: assignedRole,
      aliases: [name],
      sourceSpan: { start: 0, end: name.length, text: name },
    });
  }

  return parties;
}

// ─── DEDUPLICATION & MERGE ─────────────────────────────────────

function deduplicateParties(all: Party[]): Party[] {
  const byRole = new Map<string, Party>();

  for (const p of all) {
    const existing = byRole.get(p.role);
    if (!existing) {
      byRole.set(p.role, { ...p, aliases: [...new Set(p.aliases)] });
    } else {
      // Merge aliases
      const aliases = new Set([...existing.aliases, ...p.aliases]);
      // Prefer longer name (likely the full legal name)
      const name = p.name.length > existing.name.length ? p.name : existing.name;
      byRole.set(p.role, { ...existing, name, aliases: [...aliases] });
    }
  }

  return [...byRole.values()];
}

// ─── MAIN EXTRACTOR ────────────────────────────────────────────

export function extractParties(
  raw: string,
  sections: Section[],
  definitions: Definition[]
): Party[] {
  // Try each pattern in priority order
  let parties = extractFromPreamble(raw);

  if (parties.length < 2) {
    const fromDefs = extractFromDefinitions(definitions);
    for (const p of fromDefs) {
      if (!parties.some(existing => existing.role === p.role)) {
        parties.push(p);
      }
    }
  }

  if (parties.length < 2) {
    const fromBetween = extractFromBetween(raw);
    for (const p of fromBetween) {
      if (!parties.some(existing => existing.role === p.role)) {
        parties.push(p);
      }
    }
  }

  if (parties.length < 2) {
    const fromFreq = extractFromFrequency(raw);
    for (const p of fromFreq) {
      if (!parties.some(existing => existing.role === p.role)) {
        parties.push(p);
      }
    }
  }

  return deduplicateParties(parties);
}
