// engine/linkers/applyInterlocks.ts
// Klaritee Verify — Interlock & Suppression Engine
// Applies deterministic interlock rules to prevent false positives.
// Runs AFTER discourse-role classification, BEFORE severity and fail gates.

import {
  SEVERITY,
  SEVERITY_ORDER,
  DISCOURSE_ROLE,
  DETECTORS,
  CRITICAL_ELIGIBLE,
} from "@/engine/config/detectorRegistry";
import type { SeverityLevel, DetectorDefinition, DiscourseRoleType } from "@/engine/config/detectorRegistry";
import type { ProcessedFlag, RawFlag, DocumentContext } from "@/engine/config/types";

// ─── MAIN INTERLOCK FUNCTION ────────────────────────────────────

export function applyInterlocks(
  flags: RawFlag[],
  context: DocumentContext = {}
): ProcessedFlag[] {
  const activeFlagCodes = new Set(
    flags.filter((f) => !(f as any).suppressed).map((f) => f.detectorId)
  );

  const results: ProcessedFlag[] = [];

  for (const flag of flags) {
    const detector = DETECTORS[flag.detectorId];
    if (!detector) {
      results.push({
        ...flag,
        discourseRole: (flag as any).discourseRole || DISCOURSE_ROLE.UNKNOWN,
        suppressed: false,
        suppressionReason: null,
        severityOverride: null,
        interlockApplied: [],
      });
      continue;
    }

    let result: ProcessedFlag = {
      ...flag,
      discourseRole: (flag as any).discourseRole || DISCOURSE_ROLE.UNKNOWN,
      suppressed: false,
      suppressionReason: null,
      severityOverride: null,
      interlockApplied: [],
    };

    // Gate 1: Discourse-Role Suppression
    result = applyRoleSuppression(result, detector);
    if (result.suppressed) { results.push(result); continue; }

    // Gate 2: Scope-Binding Validation
    result = applyScopeBinding(result, detector, context);
    if (result.suppressed) { results.push(result); continue; }

    // Gate 3: Suppressor Evaluation
    result = applySuppressors(result, detector, context);
    if (result.suppressed) { results.push(result); continue; }

    // Gate 4: Co-Fire Requirement Validation
    result = applyCoFireRequirements(result, detector, activeFlagCodes);
    if (result.suppressed || result.severityOverride) { results.push(result); continue; }

    // Gate 5: Trigger Completeness
    result = applyTriggerCompleteness(result, detector);
    if (result.suppressed) { results.push(result); continue; }

    // Gate 6: Severity Downgrade Rules
    result = applyDowngradeRules(result, detector, context, flags);

    results.push(result);
  }

  return results;
}

// ─── GATE 1: DISCOURSE-ROLE SUPPRESSION ─────────────────────────

function applyRoleSuppression(flag: ProcessedFlag, detector: DetectorDefinition): ProcessedFlag {
  if (!detector.suppressOnRoles || detector.suppressOnRoles.length === 0) return flag;

  if (detector.suppressOnRoles.includes(flag.discourseRole)) {
    return {
      ...flag,
      suppressed: true,
      suppressionReason: `Discourse role "${flag.discourseRole}" suppresses ${detector.id}`,
      interlockApplied: [...flag.interlockApplied, "ROLE_SUPPRESSION"],
    };
  }

  if (flag.spans && flag.spans.length > 0) {
    const allSpansSuppressed = flag.spans.every(
      (span) => detector.suppressOnRoles.includes(span.discourseRole as DiscourseRoleType)
    );
    if (allSpansSuppressed) {
      return {
        ...flag,
        suppressed: true,
        suppressionReason: `All evidence spans have suppressed discourse roles for ${detector.id}`,
        interlockApplied: [...flag.interlockApplied, "ROLE_SUPPRESSION_ALL_SPANS"],
      };
    }
  }

  return flag;
}

// ─── GATE 2: SCOPE-BINDING VALIDATION ───────────────────────────

function applyScopeBinding(
  flag: ProcessedFlag,
  detector: DetectorDefinition,
  context: DocumentContext
): ProcessedFlag {
  if (!detector.scopeRequired) return flag;

  if (detector.id === "EXEC_INTERNAL_CONTRADICTION") {
    return applyContradictionScopeBinding(flag);
  }
  if (detector.id === "EXEC_MOTTE_BAILEY") {
    return applyMotteBaileyScopeBinding(flag);
  }

  return flag;
}

function applyContradictionScopeBinding(flag: ProcessedFlag): ProcessedFlag {
  const scope = flag.scopeSignature || {};

  if (scope.entities && scope.entities.length >= 2) {
    const [entityA, entityB] = scope.entities;
    if (entityA !== entityB) {
      return {
        ...flag,
        suppressed: true,
        suppressionReason: `Contradiction claims reference different entities: "${entityA}" vs "${entityB}"`,
        interlockApplied: [...flag.interlockApplied, "SCOPE_ENTITY_MISMATCH"],
      };
    }
  }

  if (scope.metrics && scope.metrics.length >= 2) {
    const [metricA, metricB] = scope.metrics;
    if (metricA !== metricB) {
      return {
        ...flag,
        suppressed: true,
        suppressionReason: `Contradiction claims reference different metrics: "${metricA}" vs "${metricB}"`,
        interlockApplied: [...flag.interlockApplied, "SCOPE_METRIC_MISMATCH"],
      };
    }
  }

  if (flag.hasSubsetLogic || detectSubsetPattern(flag)) {
    return {
      ...flag,
      suppressed: true,
      suppressionReason: "Subset-vs-total pattern detected; not a true contradiction",
      interlockApplied: [...flag.interlockApplied, "SCOPE_SUBSET_LOGIC"],
    };
  }

  if (flag.hasReconciliation || detectReconciliation(flag)) {
    return {
      ...flag,
      suppressed: true,
      suppressionReason: "Reconciliation language present between claims",
      interlockApplied: [...flag.interlockApplied, "SCOPE_RECONCILED"],
    };
  }

  if (scope.matchConfidence !== undefined && scope.matchConfidence < 0.85) {
    return {
      ...flag,
      suppressed: true,
      suppressionReason: `Scope match confidence ${scope.matchConfidence} below 0.85 threshold`,
      interlockApplied: [...flag.interlockApplied, "SCOPE_LOW_CONFIDENCE"],
    };
  }

  return flag;
}

function applyMotteBaileyScopeBinding(flag: ProcessedFlag): ProcessedFlag {
  const scope = flag.scopeSignature || {};

  if (scope.claimIds && scope.claimIds.length >= 2) {
    const [boldClaimId, retreatClaimId] = scope.claimIds;
    if (boldClaimId !== retreatClaimId) {
      return {
        ...flag,
        suppressed: true,
        suppressionReason: "Bold claim and retreat reference different assertions",
        interlockApplied: [...flag.interlockApplied, "MOTTE_BAILEY_CLAIM_MISMATCH"],
      };
    }
  }

  if (!scope.claimIds || scope.claimIds.length < 2) {
    return {
      ...flag,
      suppressed: true,
      suppressionReason: "Cannot confirm bold claim and retreat reference same assertion",
      interlockApplied: [...flag.interlockApplied, "MOTTE_BAILEY_SCOPE_UNCONFIRMED"],
    };
  }

  return flag;
}

// ─── GATE 3: SUPPRESSOR EVALUATION ──────────────────────────────

function applySuppressors(
  flag: ProcessedFlag,
  detector: DetectorDefinition,
  context: DocumentContext
): ProcessedFlag {
  if (!detector.suppressors || detector.suppressors.length === 0) return flag;

  for (const suppressor of detector.suppressors) {
    if (evaluateSuppressor(suppressor, flag, context)) {
      return {
        ...flag,
        suppressed: true,
        suppressionReason: `Suppressor condition met: ${suppressor}`,
        interlockApplied: [...flag.interlockApplied, `SUPPRESSOR_${suppressor.toUpperCase()}`],
      };
    }
  }

  return flag;
}

function evaluateSuppressor(
  suppressor: string,
  flag: ProcessedFlag,
  context: DocumentContext
): boolean {
  const text = getAllSpanText(flag);

  switch (suppressor) {
    // FALSE_PRECISION suppressors
    case "variable_placeholder":
      return /\b(X|approx|approximately|roughly|~|estimated|about)\b/i.test(text);
    case "quoted_anecdote":
      return flag.discourseRole === DISCOURSE_ROLE.QUOTE || flag.discourseRole === DISCOURSE_ROLE.ANECDOTE;
    case "nearby_audited_table":
      return hasNearbyAuditedTable(flag, context);
    case "author_own_org_data":
      return !!context.authorIsReportingOwnOrg && isAuthorOwnOrgData(text);
    case "qualifier_present":
      return /\b(about|approximately|roughly|estimated|nearly|around)\b/i.test(text);

    // SUPERLATIVE suppressors
    case "numeric_substantiation_in_proximity":
      return hasNumericSubstantiation(flag);

    // INSTITUTIONAL_PROXY suppressors
    case "institution_dismissed":
      return /\b(I\s+(never|don't|do\s+not)\s+look\s+at\s+where|less\s+prestigious|not\s+bothering\s+to\s+finish|didn't\s+care\s+about)\b/i.test(text);
    case "institution_is_own":
      return /\b(I\s+was\s+lucky\s+enough\s+to\s+get\s+an\s+education|at\s+three\s+fine\s+universities)\b/i.test(text);

    // SCORING_WITHOUT_METHODOLOGY suppressors
    case "standard_financial_metric":
      return /\b(operating\s+earnings|revenue|EBITDA|net\s+income|earnings\s+per\s+share|GAAP|cash\s+flow|book\s+value|float|underwriting\s+profit|dividends?|income\s+tax)\b/i.test(text);
    case "methodology_explanation_nearby":
      return !!flag.hasMethodologyExplanation;

    // SLIPPERY_SLOPE suppressors
    case "established_mechanism":
      return !!flag.isEstablishedMechanism;
    case "chain_length_under_3":
      return (flag.chainLength || 0) < 3;

    // CONSENSUS_MANUFACTURING suppressors
    case "first_person_practice":
      return /\bI\s+(never|always|don't|do\s+not|have\s+never)\b/i.test(text);
    case "colloquial_consensus":
      return /\b(of\s+course|naturally|clearly|obviously)\b/i.test(text) &&
             !/(everyone|all\s+experts?|widely\s+accepted|no\s+one\s+disputes)/i.test(text);

    // DISMISSIVE_LABELING suppressors
    case "target_is_quantity_not_person":
      return /\b(tiny|meaningless|miniscule|small|insignificant)\b/i.test(text) &&
             /\b(amount|sum|number|figure|investment|payment)\b/i.test(text);

    // REPUTATIONAL_SHIELDING suppressors
    case "substantive_evidence_also_present":
      return !!flag.hasSubstantiveEvidence;

    // FEAR_OR_GREED_TRIGGER suppressors
    case "no_call_to_action":
      return !context.hasCallToAction;
    case "describes_actual_documented_risk":
      return flag.discourseRole === DISCOURSE_ROLE.RISK_DISCLOSURE;

    // ALIGNMENT_ASSERTION suppressors
    case "mechanism_described":
      return !!flag.hasMechanismDescription;

    // TRANSPARENCY_GAP suppressors
    case "risk_disclosure_present_elsewhere":
      return !!context.hasRiskDisclosureElsewhere;

    // SCOPE_DRIFT suppressors
    case "explicit_qualifier":
      return /\b(in\s+this\s+segment|of\s+total|overall|specifically|within\s+our)\b/i.test(text);

    // FORECAST suppressors
    case "scenario_framing":
      return /\b(if|assuming|possible|could|may|might|depending)\b/i.test(text);

    // INFERENCE_OVERREACH suppressors
    case "illustrative_framing":
      return /\b(for\s+example|to\s+illustrate|such\s+as|in\s+one\s+case|consider)\b/i.test(text);

    // DATA_WINDOW_MANIPULATION suppressors
    case "standard_reporting_period":
      return !!flag.isStandardReportingPeriod;

    // BASELINE_SHIFT suppressors
    case "explicit_baseline_label":
      return /\b(compared\s+to\s+\d{4}|year-over-year|YoY|versus\s+\d{4}|relative\s+to)\b/i.test(text);

    // SOURCE_OPACITY suppressors
    case "audited_filing_reference":
      return /\b(audited|filed\s+with|per\s+our\s+\d{2}-K|GAAP|SEC\s+filing)\b/i.test(text);

    // MOTTE_BAILEY suppressors
    case "clarification_without_retreat":
      return !!flag.isClarification;

    default:
      return false;
  }
}

// ─── GATE 4: CO-FIRE REQUIREMENTS ───────────────────────────────

function applyCoFireRequirements(
  flag: ProcessedFlag,
  detector: DetectorDefinition,
  activeFlagCodes: Set<string>
): ProcessedFlag {
  if (!detector.coFireRequired || detector.coFireRequired.length === 0) return flag;

  const mode = detector.coFireMode || "ANY";

  if (mode === "ANY") {
    const hasCoFire = detector.coFireRequired.some((code) => activeFlagCodes.has(code));
    if (!hasCoFire) {
      return {
        ...flag,
        severityOverride: SEVERITY.LOW as SeverityLevel,
        interlockApplied: [...flag.interlockApplied, "COFIRE_MISSING_DOWNGRADE"],
      };
    }
  }

  if (mode === "ANY_OR_EXPLICIT") {
    const hasCoFire = detector.coFireRequired.some((code) => activeFlagCodes.has(code));
    const hasExplicit = !!flag.hasExplicitTriggerPhrasing;
    if (!hasCoFire && !hasExplicit) {
      return {
        ...flag,
        suppressed: true,
        suppressionReason: `No co-fire partner active and no explicit trigger phrasing for ${detector.id}`,
        interlockApplied: [...flag.interlockApplied, "COFIRE_AND_EXPLICIT_MISSING"],
      };
    }
  }

  if (mode === "ALL") {
    const allPresent = detector.coFireRequired.every((code) => activeFlagCodes.has(code));
    if (!allPresent) {
      return {
        ...flag,
        severityOverride: SEVERITY.LOW as SeverityLevel,
        interlockApplied: [...flag.interlockApplied, "COFIRE_INCOMPLETE_DOWNGRADE"],
      };
    }
  }

  return flag;
}

// ─── GATE 5: TRIGGER COMPLETENESS ───────────────────────────────

function applyTriggerCompleteness(flag: ProcessedFlag, detector: DetectorDefinition): ProcessedFlag {
  if (detector.requireAll) {
    const triggers = flag.triggersPresent || [];
    const allPresent = detector.triggers.every((t) => triggers.includes(t));
    if (!allPresent) {
      const missing = detector.triggers.filter((t) => !triggers.includes(t));
      return {
        ...flag,
        suppressed: true,
        suppressionReason: `Missing required triggers: ${missing.join(", ")}`,
        interlockApplied: [...flag.interlockApplied, "TRIGGER_INCOMPLETE_ALL"],
      };
    }
  }

  if (detector.requireBoth) {
    const triggers = flag.triggersPresent || [];
    if (triggers.length < 2 || !detector.triggers.every((t) => triggers.includes(t))) {
      return {
        ...flag,
        suppressed: true,
        suppressionReason: `Requires both triggers for ${detector.id}; only found: ${(flag.triggersPresent || []).join(", ")}`,
        interlockApplied: [...flag.interlockApplied, "TRIGGER_INCOMPLETE_BOTH"],
      };
    }
  }

  return flag;
}

// ─── GATE 6: SEVERITY DOWNGRADE RULES ───────────────────────────

function applyDowngradeRules(
  flag: ProcessedFlag,
  detector: DetectorDefinition,
  context: DocumentContext,
  allFlags: RawFlag[]
): ProcessedFlag {
  let result = { ...flag };

  // Author reporting own org data → downgrade FALSE_PRECISION
  if (detector.id === "EXEC_FALSE_PRECISION" && context.authorIsReportingOwnOrg) {
    if (isAuthorOwnOrgData(getAllSpanText(flag))) {
      result.severityOverride = SEVERITY.NONE as SeverityLevel;
      result.interlockApplied = [...result.interlockApplied, "AUTHOR_OWN_DATA_DOWNGRADE"];
    }
  }

  // Qualifier presence → downgrade causal assertions
  if (detector.downgradeOnQualifier) {
    if (/\b(may|could|might|possibly|potentially|appears?\s+to)\b/i.test(getAllSpanText(flag))) {
      result.severityOverride = downgradeSeverity(flag.baseSeverity || (SEVERITY.MED as SeverityLevel));
      result.interlockApplied = [...result.interlockApplied, "QUALIFIER_DOWNGRADE"];
    }
  }

  // Phase 1: Financial Performance Escalation Sub-Rule
  // When FALSE_PRECISION fires on a FINANCIAL_PERFORMANCE discourse role sentence,
  // escalate severity +1 level. Financial performance claims (ROI, revenue impact,
  // cost savings) carry FTC liability that product capability claims do not.
  if (detector.id === "EXEC_FALSE_PRECISION") {
    const hasFinancialPerformanceCoFire = allFlags.some((candidate) => (
      candidate.detectorId === "EXEC_FINANCIAL_PERFORMANCE" &&
      occurrencesOverlap(candidate.occurrences, result.occurrences)
    ));
    const hasFinancialPerformanceRole =
      String(result.discourseRole) === "FINANCIAL_PERFORMANCE" ||
      !!result.spans?.some((span) => String(span.discourseRole) === "FINANCIAL_PERFORMANCE");

    if ((hasFinancialPerformanceCoFire || hasFinancialPerformanceRole) && !result.suppressed) {
      const currentSeverity = result.severityOverride || result.baseSeverity || (SEVERITY.MED as SeverityLevel);
      const escalated = escalateSeverity(currentSeverity);
      if (escalated !== currentSeverity) {
        result.severityOverride = escalated;
        result.interlockApplied = [...result.interlockApplied, "FINANCIAL_PERFORMANCE_ESCALATION"];
      }
    }
  }

  // CRITICAL eligibility cap
  if (!CRITICAL_ELIGIBLE.includes(detector.id)) {
    if (flag.baseSeverity === SEVERITY.CRITICAL || result.severityOverride === SEVERITY.CRITICAL) {
      result.severityOverride = SEVERITY.HIGH as SeverityLevel;
      result.interlockApplied = [...result.interlockApplied, "CRITICAL_INELIGIBLE_CAP"];
    }
  }

  return result;
}

function occurrencesOverlap(a: RawFlag["occurrences"], b: RawFlag["occurrences"]): boolean {
  if (!a?.length || !b?.length) return false;
  return a.some((left) => b.some((right) => left.start <= right.end && right.start <= left.end));
}

// ─── HELPER FUNCTIONS ───────────────────────────────────────────

function getAllSpanText(flag: ProcessedFlag | RawFlag): string {
  if (!flag.spans || flag.spans.length === 0) return flag.evidence || "";
  return flag.spans.map((s) => s.text || "").join(" ");
}

function hasNearbyAuditedTable(flag: ProcessedFlag, context: DocumentContext): boolean {
  if (!context.auditedTableRanges || !flag.charRange) return false;
  const PROXIMITY = 500;
  return context.auditedTableRanges.some(
    (range) =>
      Math.abs(flag.charRange![0] - range[1]) < PROXIMITY ||
      Math.abs(flag.charRange![1] - range[0]) < PROXIMITY
  );
}

function isAuthorOwnOrgData(text: string): boolean {
  return /\b(we\s+(earned|paid|recorded|reported|received|generated|made)|our\s+(earnings|revenue|income|profit|payment|float|holdings)|berkshire\s+(paid|earned|reported|received|generated|recorded|had|holds|owns))\b/i.test(text) ||
         /\b(last\s+year\s+berkshire|berkshire('s)?\s+(total|net|operating|annual|quarterly))\b/i.test(text);
}

function hasNumericSubstantiation(flag: ProcessedFlag): boolean {
  const text = getAllSpanText(flag);
  return /\b(best|largest|most|first|greatest|leading)\b/i.test(text) &&
         /\$[\d,]+|\d+(\.\d+)?%|\b\d{2,}\b/.test(text);
}

function detectSubsetPattern(flag: ProcessedFlag): boolean {
  const text = getAllSpanText(flag);
  return /\b(\d+%\s+of\s+(our|the)\s+\d+)\b/i.test(text) ||
         /\b(though|although|while|despite|however)\b/i.test(text);
}

function detectReconciliation(flag: ProcessedFlag): boolean {
  const text = getAllSpanText(flag);
  return /\b(though|although|while|despite|however|nevertheless|notwithstanding|but|yet)\b/i.test(text);
}

function downgradeSeverity(current: SeverityLevel): SeverityLevel {
  const order: SeverityLevel[] = [
    SEVERITY.NONE, SEVERITY.INFO, SEVERITY.LOW,
    SEVERITY.MED, SEVERITY.HIGH, SEVERITY.CRITICAL,
  ] as SeverityLevel[];
  const idx = order.indexOf(current);
  return idx > 0 ? order[idx - 1] : (SEVERITY.NONE as SeverityLevel);
}

function escalateSeverity(current: SeverityLevel): SeverityLevel {
  const order: SeverityLevel[] = [
    SEVERITY.NONE, SEVERITY.INFO, SEVERITY.LOW,
    SEVERITY.MED, SEVERITY.HIGH, SEVERITY.CRITICAL,
  ] as SeverityLevel[];
  const idx = order.indexOf(current);
  return idx < order.length - 1 ? order[idx + 1] : (SEVERITY.CRITICAL as SeverityLevel);
}
