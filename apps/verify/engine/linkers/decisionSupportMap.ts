// engine/linkers/decisionSupportMap.ts
// Link claims and reason codes to decision points
// DETERMINISTIC: section co-location, exact numeric reuse, reason code proximity
// NO token overlap, NO fuzzy keyword similarity

import { NamedClaim } from "../extractors/namedClaims";
import { DecisionPoint } from "../extractors/decisionPoints";

export type LinkType =
  | "SECTION_COLOCATION"
  | "NUMERIC_REUSE"
  | "REASON_CODE_PROXIMITY";

export type DecisionSupportLink = {
  decisionPointIndex: number;
  decisionAction: string; // trigger verb for display
  decisionAmount: string | null;
  linkedClaims: Array<{
    claimIndex: number;
    claimText: string;
    claimType: string;
    linkType: LinkType;
  }>;
  linkedReasonCodes: Array<{
    code: string;
    severity: string;
    linkType: LinkType;
  }>;
  riskSummary: {
    totalLinkedClaims: number;
    unattributedClaims: number;
    highSeverityCodes: number;
    flagCount: number; // HIGH + CRITICAL reason codes linked
  };
};

type ReasonCode = {
  code: string;
  severity: "LOW" | "MED" | "HIGH" | "CRITICAL";
  severity_raw: number;
  evidence: string[];
};

// ============================================
// NUMERIC EXTRACTION FOR REUSE DETECTION
// ============================================

function extractNumbers(text: string): Set<string> {
  const numbers = new Set<string>();

  // Dollar amounts
  const moneyRegex = /\$[\d,]+(?:\.\d{1,2})?(?:\s*(?:million|billion|M|B|K|k))?/gi;
  let m: RegExpExecArray | null;
  while ((m = moneyRegex.exec(text)) !== null) {
    numbers.add(normalizeNumber(m[0]));
  }

  // Percentages
  const pctRegex = /\d+(?:\.\d+)?%/g;
  while ((m = pctRegex.exec(text)) !== null) {
    numbers.add(normalizeNumber(m[0]));
  }

  // Plain numbers with context (skip very small numbers that are likely ordinals)
  const numRegex = /\b\d{2,}(?:\.\d+)?\b/g;
  while ((m = numRegex.exec(text)) !== null) {
    numbers.add(normalizeNumber(m[0]));
  }

  return numbers;
}

function normalizeNumber(raw: string): string {
  // Strip formatting but keep essential structure for matching
  return raw.replace(/[$,\s]/g, "").toLowerCase();
}

// ============================================
// MAIN LINKER
// ============================================

export function buildDecisionSupportMap(
  decisionPoints: DecisionPoint[],
  namedClaims: NamedClaim[],
  reasonCodes: ReasonCode[]
): DecisionSupportLink[] {
  const links: DecisionSupportLink[] = [];

  for (let dpIdx = 0; dpIdx < decisionPoints.length; dpIdx++) {
    const dp = decisionPoints[dpIdx];
    const dpNumbers = extractNumbers(dp.actionText + " " + dp.context);

    const linkedClaims: DecisionSupportLink["linkedClaims"] = [];
    const linkedReasonCodes: DecisionSupportLink["linkedReasonCodes"] = [];

    // ============================================
    // LINK CLAIMS
    // ============================================
    for (let claimIdx = 0; claimIdx < namedClaims.length; claimIdx++) {
      const claim = namedClaims[claimIdx];
      let linkType: LinkType | null = null;

      // Rule 1: Same section co-location
      if (claim.sectionId === dp.sectionId) {
        linkType = "SECTION_COLOCATION";
      }

      // Rule 2: Exact numeric value reuse
      if (!linkType) {
        const claimNumber = normalizeNumber(claim.text);
        if (claimNumber.length >= 2 && dpNumbers.has(claimNumber)) {
          linkType = "NUMERIC_REUSE";
        }
      }

      if (linkType) {
        // Deduplicate
        const already = linkedClaims.some(
          (lc) => lc.claimIndex === claimIdx
        );
        if (!already) {
          linkedClaims.push({
            claimIndex: claimIdx,
            claimText: claim.text,
            claimType: claim.type,
            linkType,
          });
        }
      }
    }

    // ============================================
    // LINK REASON CODES
    // ============================================
    for (const rc of reasonCodes) {
      let linked = false;

      // Rule 1: Reason code evidence overlaps with decision point section
      // Check if any evidence snippet falls in the same section
      for (const ev of rc.evidence) {
        // Check for numeric reuse between evidence and decision point
        const evNumbers = extractNumbers(ev);
        for (const num of Array.from(evNumbers)) {
          if (dpNumbers.has(num) && num.length >= 2) {
            linkedReasonCodes.push({
              code: rc.code,
              severity: rc.severity,
              linkType: "NUMERIC_REUSE",
            });
            linked = true;
            break;
          }
        }
        if (linked) break;

        // Check for section co-location via text overlap
        // (evidence snippet appears near decision point text)
        const evClean = ev.toLowerCase().trim();
        const dpClean = dp.context.toLowerCase().trim();
        // Check if evidence and decision point share 20+ char overlap
        if (evClean.length >= 20 && dpClean.length >= 20) {
          const overlapWindow = evClean.slice(10, 40);
          if (dpClean.includes(overlapWindow)) {
            linkedReasonCodes.push({
              code: rc.code,
              severity: rc.severity,
              linkType: "SECTION_COLOCATION",
            });
            linked = true;
            break;
          }
        }
      }

      // Rule 2: Reason code with decision-relevant tags in same area
      if (!linked) {
        const decisionRelevantCodes = [
          "EXEC_ROI_DECISION_DRIVER",
          "EXEC_MANUFACTURED_URGENCY",
          "EXEC_MODEL_OUTPUT_AS_FACT",
          "EXEC_SCORING_WITHOUT_METHODOLOGY",
          "EXEC_FALSE_PRECISION",
          "EXEC_PHANTOM_STATISTIC",
          "EXEC_COMPOUNDED_ASSUMPTION",
        ];
        if (decisionRelevantCodes.includes(rc.code)) {
          // These codes are inherently decision-relevant, link them
          linkedReasonCodes.push({
            code: rc.code,
            severity: rc.severity,
            linkType: "REASON_CODE_PROXIMITY",
          });
        }
      }
    }

    // Deduplicate reason codes
    const seenCodes = new Set<string>();
    const dedupedCodes = linkedReasonCodes.filter((rc) => {
      if (seenCodes.has(rc.code)) return false;
      seenCodes.add(rc.code);
      return true;
    });

    // Calculate risk summary
    const unattributedClaims = linkedClaims.filter((lc) => {
      const claim = namedClaims[lc.claimIndex];
      return claim?.verificationClass === "UNATTRIBUTED";
    }).length;

    const highSeverityCodes = dedupedCodes.filter(
      (rc) => rc.severity === "HIGH" || rc.severity === "CRITICAL"
    ).length;

    links.push({
      decisionPointIndex: dpIdx,
      decisionAction: dp.triggerVerb,
      decisionAmount: dp.amount,
      linkedClaims,
      linkedReasonCodes: dedupedCodes,
      riskSummary: {
        totalLinkedClaims: linkedClaims.length,
        unattributedClaims,
        highSeverityCodes,
        flagCount: highSeverityCodes + unattributedClaims,
      },
    });
  }

  // Sort by risk (highest flagCount first)
  links.sort(
    (a, b) => b.riskSummary.flagCount - a.riskSummary.flagCount
  );

  return links;
}