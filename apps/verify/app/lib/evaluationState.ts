// @ts-nocheck
import type { ExecEvaluation } from "@/lib/engine/types";
import { darkColors, type ThemeColors, getSeverityColors, getVerdictTints } from "@/lib/ui/theme";
import { validateRepairSuggestion } from "./validateRepair";

export const safeWindow = typeof globalThis !== "undefined" ? (globalThis as any).window : undefined;

// Active palette — updated at render time by Page component
export let colors: ThemeColors = darkColors;
export let VERDICT_TINTS = getVerdictTints(true);

export function setStateColors(c: ThemeColors, isDark: boolean) {
  colors = c;
  severityColors = getSeverityColors(c);
  VERDICT_TINTS = getVerdictTints(isDark);
}

/* ── Source & Document Type Options ─────────────────────────────── */

export const SOURCE_OPTIONS = [
  { value: 'claude', label: 'Claude' },
  { value: 'chatgpt', label: 'ChatGPT' },
  { value: 'gemini', label: 'Gemini' },
  { value: 'grok', label: 'Grok' },
  { value: 'harvey', label: 'Harvey' },
  { value: 'other_ai', label: 'Other AI' },
  { value: 'user', label: 'User' },
] as const;

export const DOCUMENT_TYPE_OPTIONS = [
  { value: 'client_memo', label: 'Client Memo' },
  { value: 'legal_brief', label: 'Legal Brief' },
  { value: 'investor_update', label: 'Investor Update' },
  { value: 'earnings_communication', label: 'Earnings Communication' },
  { value: 'internal_policy', label: 'Internal Policy' },
  { value: 'compliance', label: 'Compliance' },
  { value: 'press_release', label: 'Press Release / Public Statement' },
  { value: 'board_communication', label: 'Board Communication' },
  { value: 'regulatory_filing', label: 'Regulatory Filing' },
  { value: 'marketing_copy', label: 'Marketing Copy' },
  { value: 'general_other', label: 'General / Other' },
] as const;

export type SourceValue = typeof SOURCE_OPTIONS[number]['value'];
export type DocumentTypeValue = typeof DOCUMENT_TYPE_OPTIONS[number]['value'];

export function getSourceLabel(value: string | null | undefined): string {
  if (!value) return '\u2014';
  const found = SOURCE_OPTIONS.find(opt => opt.value === value);
  return found ? found.label : value;
}

export function getDocumentTypeLabel(value: string | null | undefined): string {
  if (!value) return '\u2014';
  const found = DOCUMENT_TYPE_OPTIONS.find(opt => opt.value === value);
  return found ? found.label : value;
}


/* ── Extraction helpers ───────────────────────────────────────────── */

export const verificationColor = (v: string) => {
  if (v === "EXTERNAL_VERIFIABLE") return colors.external;
  if (v === "INTERNAL_ONLY") return colors.internal;
  return colors.unattributed;
};

export const verificationLabel = (v: string) => {
  if (v === "EXTERNAL_VERIFIABLE") return "External";
  if (v === "INTERNAL_ONLY") return "Internal";
  return "Unattributed";
};

export const riskLabel = (flagCount: number) => {
  if (flagCount >= 3) return { label: "High", color: colors.fail };
  if (flagCount >= 1) return { label: "Moderate", color: colors.medium };
  return { label: "Low", color: colors.pass };
};

// Date extraction function
export const extractDates = (text: string): string[] => {
  const datePatterns = [
    // MM/DD/YYYY, MM-DD-YYYY, MM.DD.YYYY
    /\b(0?[1-9]|1[0-2])[\/\-\.](0?[1-9]|[12]\d|3[01])[\/\-\.](\d{4}|\d{2})\b/g,
    // YYYY-MM-DD (ISO format)
    /\b\d{4}[\/\-\.](0?[1-9]|1[0-2])[\/\-\.](0?[1-9]|[12]\d|3[01])\b/g,
    // Month DD, YYYY or Month DD YYYY
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?,?\s+\d{4}\b/gi,
    // DD Month YYYY
    /\b(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December),?\s+\d{4}\b/gi,
    // Month YYYY
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/gi,
    // Abbreviated months: Jan, Feb, Mar, etc.
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+(0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?,?\s+\d{4}\b/gi,
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.?\s+\d{4}\b/gi,
    // Standalone years (4 digits, 1900-2099)
    /\b(19|20)\d{2}\b/g,
    // Q1 2024, Q2 2025, etc.
    /\bQ[1-4]\s+\d{4}\b/gi,
    // Fiscal year references
    /\bFY\s*\d{2,4}\b/gi,
    // Relative dates
    /\b(last|next|this)\s+(week|month|quarter|year)\b/gi,
    /\b(early|mid|late)\s+(19|20)\d{2}\b/gi,
    // By end of year, by 2025, etc.
    /\bby\s+(the\s+)?end\s+of\s+(this\s+)?(year|\d{4})\b/gi,
    /\bby\s+\d{4}\b/gi,
    // Within X years
    /\bwithin\s+(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(to\s+\w+\s+)?(years?|months?)\b/gi,
    // X years ago/from now
    /\b\d+\s+years?\s+(ago|from\s+now)\b/gi,
  ];

  const found: Set<string> = new Set();
  
  for (const pattern of datePatterns) {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(match => found.add(match.trim()));
    }
  }

  // Sort by appearance order in text
  const sortedDates = Array.from(found).sort((a, b) => {
    const posA = text.toLowerCase().indexOf(a.toLowerCase());
    const posB = text.toLowerCase().indexOf(b.toLowerCase());
    return posA - posB;
  });

  return sortedDates;
};

// Responsive CSS with media queries — theme-aware
export const getResponsiveStyles = (c: ThemeColors) => `
  *, *::before, *::after { box-sizing: border-box; }
  
  .main-grid {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  
  @media (min-width: 1024px) {
    .main-grid.has-result {
      display: grid;
      grid-template-columns: 1fr;
    }
    .main-grid.analysis-layout {
      grid-template-columns: 30fr 70fr;
      gap: 16px;
    }
  }

  .score-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 12px;
  }
  
  @media (min-width: 640px) {
    .score-grid {
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
    }
  }
  
  .two-col-grid {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  
  @media (min-width: 768px) {
    .two-col-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
    }
  }
  
  .compare-inputs {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  @media (min-width: 768px) {
    .compare-inputs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
  }
  
  .compare-results {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  @media (min-width: 768px) {
    .compare-results {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
    }
  }
  
  .header-row {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  
  @media (min-width: 640px) {
    .header-row {
      flex-direction: row;
      justify-content: space-between;
      align-items: flex-start;
    }
  }
  
  .mode-toggle {
    display: flex;
    gap: 8px;
  }
  
  .header-controls {
    display: flex;
    flex-direction: column;
    gap: 8px;
    align-items: flex-start;
  }
  
  @media (min-width: 640px) {
    .header-controls {
      align-items: flex-end;
    }
  }
  
  .improvement-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
  }
  
  @media (min-width: 640px) {
    .improvement-content {
      flex-direction: row;
      justify-content: center;
      gap: 24px;
    }
  }
  
  .improvement-arrow {
    font-size: 24px;
    color: #71717a;
  }
  
  @media (max-width: 639px) {
    .improvement-arrow {
      transform: rotate(90deg);
    }
  }
  
  .change-box {
    padding: 12px 24px;
    border-radius: 8px;
    text-align: center;
  }
  
  @media (min-width: 640px) {
    .change-box {
      margin-left: 24px;
    }
  }
  
  .footer-row {
    display: flex;
    flex-direction: column;
    gap: 8px;
    text-align: center;
  }
  
  @media (min-width: 640px) {
    .footer-row {
      flex-direction: row;
      justify-content: space-between;
      text-align: left;
    }
  }
  
  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .repair-grid {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 16px;
  }

  @media (max-width: 1024px) {
    .repair-grid {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 768px) {
    .repair-grid {
      grid-template-columns: 1fr;
    }
  }

  @keyframes jumpPulse {
    0% { background-color: ${c.jumpPulse[0]}; }
    50% { background-color: ${c.jumpPulse[1]}; }
    100% { background-color: ${c.jumpPulse[2]}; }
  }
  
  .jump-pulse {
    animation: jumpPulse 2s ease-out;
    border-radius: 2px;
  }
  
  .sticky-verdict-bar {
    position: fixed;
    top: 4px;
    left: 0;
    right: 0;
    z-index: 90;
    transform: translateY(-100%);
    opacity: 0;
    transition: transform 0.25s ease, opacity 0.25s ease;
    pointer-events: none;
  }
  
  .sticky-verdict-bar.visible {
    transform: translateY(0);
    opacity: 1;
    pointer-events: auto;
  }
  
  .container {
    padding: 24px 16px;
    padding-top: 56px;
  }
  
  @media (min-width: 640px) {
    .container {
      padding: 32px 24px;
      padding-top: 56px;
    }
  }
  
  .page-title {
    font-size: 24px;
  }
  
  @media (min-width: 640px) {
    .page-title {
      font-size: 30px;
    }
  }
  
  .big-score {
    font-size: 32px;
  }
  
  @media (min-width: 640px) {
    .big-score {
      font-size: 40px;
    }
  }
  
  .compare-score {
    font-size: 36px;
  }
  
  @media (min-width: 640px) {
    .compare-score {
      font-size: 48px;
    }
  }
  
  .dates-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 4px;
    background: ${c.cardBg};
    border: 1px solid ${c.date.border};
    border-radius: 8px;
    padding: 12px;
    min-width: 220px;
    max-width: 320px;
    max-height: 300px;
    overflow-y: auto;
    z-index: 50;
    box-shadow: ${c.tooltipShadow};
  }

  .claims-table-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .result-tabs {
    display: flex;
    gap: 0;
    margin-bottom: 0;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    align-items: flex-end;
  }

  .result-tab {
    padding: 10px 20px;
    font-size: 14px;
    font-weight: 500;
    color: ${c.textDim};
    background: ${c.cardBg};
    border: 1px solid ${c.border};
    border-bottom: none;
    border-radius: 8px 8px 0 0;
    cursor: pointer;
    white-space: nowrap;
    transition: color 0.15s ease, background-color 0.15s ease;
    letter-spacing: 0.02em;
    margin-right: -1px;
    position: relative;
  }

  .result-tab:hover {
    color: ${c.textBody};
    background: ${c.borderLight};
  }

  .result-tab.active {
    color: ${c.btnPrimaryText};
    background: ${c.btnPrimaryBg};
    border-color: ${c.btnPrimaryBg};
    z-index: 1;
  }

  .result-tab .tab-count {
    display: inline-block;
    margin-left: 6px;
    padding: 1px 6px;
    font-size: 10px;
    font-weight: 600;
    border-radius: 8px;
    background: ${c.trackBg};
    color: ${c.textDim};
    font-family: 'SF Mono', Monaco, monospace;
  }

  .result-tab.active .tab-count {
    background: rgba(255,255,255,0.2);
    color: ${c.btnPrimaryText};
  }

  .export-menu {
    position: relative;
  }

  .export-dropdown {
    position: absolute;
    top: 100%;
    right: 0;
    margin-top: 4px;
    background: ${c.cardBg};
    border: 1px solid ${c.border};
    border-radius: 8px;
    padding: 6px;
    min-width: 200px;
    z-index: 50;
    box-shadow: ${c.tooltipShadow};
  }

  .export-dropdown button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 10px 12px;
    background: none;
    border: none;
    border-radius: 6px;
    color: ${c.textMuted};
    font-size: 12px;
    cursor: pointer;
    text-align: left;
    transition: background 0.15s ease;
  }

  .export-dropdown button:hover {
    background: ${c.borderLight};
    color: ${c.textBody};
  }
`;

// Repair suggestions based on common reason codes - PRIORITY ORDERED
export const getRepairSuggestions = (reasons: ExecEvaluation["reasons"], lens: "EXEC" | "COMPLIANCE" | "CONTRACT") => {
  const repairs: Array<{ title: string; effort: "low" | "medium" | "high"; description: string; impact: string }> = [];
  
  const hasCausal = reasons.some(r => r.code.includes("CAUSAL"));
  const hasDominance = reasons.some(r => r.code.includes("DOMINANCE"));
  const hasSuperlative = reasons.some(r => r.code.includes("SUPERLATIVE") || r.code.includes("HYPE"));
  const hasHistoricalShock = reasons.some(r => r.code.includes("HISTORICAL_SHOCK"));
  const hasAnecdotal = reasons.some(r => r.code.includes("ANECDOTAL"));
  const hasSlope = reasons.some(r => r.code.includes("SLOPE") || r.code.includes("FORECAST"));
  const hasSectorSweep = reasons.some(r => r.code.includes("SECTOR_SWEEP"));
  const hasInsiderAuthority = reasons.some(r => r.code.includes("INSIDER_AUTHORITY"));
  const hasTimeline = reasons.some(r => r.code.includes("TIMELINE"));
  const hasUnfalsifiable = reasons.some(r => r.code.includes("UNFALSIFIABLE"));
  const hasEmotional = reasons.some(r => r.code.includes("EMOTIONAL"));
  const hasFalsePrecision = reasons.some(r => r.code.includes("FALSE_PRECISION"));
  const hasTestimonial = reasons.some(r => r.code.includes("TESTIMONIAL"));
  // New credibility detectors
  const hasUnnamedExpert = reasons.some(r => r.code.includes("UNNAMED_EXPERT"));
  const hasConsensus = reasons.some(r => r.code.includes("CONSENSUS"));
  const hasVagueAttribution = reasons.some(r => r.code.includes("VAGUE_ATTRIBUTION"));
  const hasInstitutionalProxy = reasons.some(r => r.code.includes("INSTITUTIONAL_PROXY"));
  const hasHerdAuthority = reasons.some(r => r.code.includes("HERD_AUTHORITY"));
  const hasSelectiveExpertise = reasons.some(r => r.code.includes("SELECTIVE_EXPERTISE"));
  const hasPhantomStatistic = reasons.some(r => r.code.includes("PHANTOM_STATISTIC"));
  const hasAppealConsequence = reasons.some(r => r.code.includes("APPEAL_TO_CONSEQUENCE"));
  const hasAuthorityAssociation = reasons.some(r => r.code.includes("AUTHORITY_BY_ASSOCIATION"));
  const hasDismissiveLabeling = reasons.some(r => r.code.includes("DISMISSIVE_LABELING"));
  // Logical fallacy detectors
  const hasFalseDichotomy = reasons.some(r => r.code.includes("FALSE_DICHOTOMY"));
  const hasSlipperySlope = reasons.some(r => r.code.includes("SLIPPERY_SLOPE"));
  const hasStrawMan = reasons.some(r => r.code.includes("STRAW_MAN"));
  const hasCircularReasoning = reasons.some(r => r.code.includes("CIRCULAR_REASONING"));
  const hasMotteBailey = reasons.some(r => r.code.includes("MOTTE_BAILEY"));
  const hasExtractability = reasons.some(r => r.code.includes("EXTRACTABILITY"));
  
  if (lens === "COMPLIANCE") {
    if (hasCausal) {
      repairs.push({
        title: "Add proof artifacts to compliance claims",
        effort: "medium",
        description: "Attach certification letters, audit reports, or dated assessments from certifying bodies.",
        impact: "Transforms assertions into verifiable claims that withstand regulatory scrutiny."
      });
    }
    repairs.push({
      title: "Scope absolute compliance language",
      effort: "low",
      description: 'Replace "fully compliant" with specific scope: "compliant with [specific requirements] as of [date]".',
      impact: "Reduces regulatory exposure by limiting claim scope to verifiable boundaries."
    });
    repairs.push({
      title: "Use correct certification terminology",
      effort: "low",
      description: 'SOC 2 is an "attestation," not a "certification." Privacy Shield was invalidated in 2020.',
      impact: "Prevents misrepresentation claims from regulators and auditors."
    });
  } else {
    // CRITICAL severity repairs first
    if (hasUnfalsifiable) {
      repairs.push({
        title: "Remove pre-emptive dismissals",
        effort: "low",
        description: 'Delete phrases that reject disagreement in advance like "anyone who disagrees" or "the debate is over." Let evidence speak.',
        impact: "Critical flag—this pattern signals weak underlying argument and damages credibility."
      });
    }
    
    if (hasDismissiveLabeling) {
      repairs.push({
        title: "Replace labels with arguments",
        effort: "medium",
        description: 'Instead of labeling opposition ("conspiracy theorist", "denier"), engage with their strongest arguments directly.',
        impact: "Ad hominem attacks undermine credibility and signal inability to rebut on substance."
      });
    }
    
    if (hasConsensus) {
      repairs.push({
        title: "Cite actual consensus evidence",
        effort: "medium",
        description: 'Replace "everyone knows" with specific surveys, meta-analyses, or named expert positions that demonstrate actual agreement.',
        impact: "Manufactured consensus is easily challenged; real consensus has receipts."
      });
    }
    
    if (hasAppealConsequence) {
      repairs.push({
        title: "Replace threats with evidence",
        effort: "low",
        description: "Remove \"you'll regret\" or \"history will judge\" language. Present evidence and let readers draw their own conclusions.",
        impact: "Fear-based persuasion indicates weak evidentiary foundation."
      });
    }
    
    if (hasSectorSweep) {
      repairs.push({
        title: "Differentiate claims by sector",
        effort: "medium",
        description: 'Instead of "lawyers, doctors, accountants will all be replaced," provide sector-specific analysis with different timelines and constraints.',
        impact: "Addresses sector sweep flags by showing domain-aware analysis rather than broad generalization."
      });
    }

    if (hasHistoricalShock) {
      repairs.push({
        title: "Remove or qualify crisis analogies",
        effort: "low",
        description: 'Avoid comparisons to COVID, 2008, or other crises unless you can establish explicit equivalence criteria.',
        impact: "Reduces emotional manipulation flags and improves structural credibility."
      });
    }

    if (hasSlope) {
      repairs.push({
        title: "Add friction acknowledgment to forecasts",
        effort: "low",
        description: 'Qualify predictions with adoption barriers, regulatory constraints, or conditional language: "If current trends continue..."',
        impact: "Reduces Exposure score by signaling appropriate uncertainty about future outcomes."
      });
    }
    
    // HIGH severity repairs
    if (hasUnnamedExpert) {
      repairs.push({
        title: "Name your experts or cite studies",
        effort: "medium",
        description: 'Replace "experts say" with "According to [Name], [Title] at [Institution]..." or link to specific published research.',
        impact: "Unnamed experts cannot be verified; named sources can be checked and add credibility."
      });
    }
    
    if (hasPhantomStatistic) {
      repairs.push({
        title: "Source all statistics",
        effort: "medium",
        description: 'Every percentage or "X out of Y" claim needs attribution: "According to [Source] (2024), 73% of..."',
        impact: "Uncited statistics are indistinguishable from fabricated ones."
      });
    }
    
    if (hasInsiderAuthority) {
      repairs.push({
        title: "Replace insider claims with verifiable evidence",
        effort: "medium",
        description: 'Convert "I work in AI so I know..." into specific data points, studies, or named sources that readers can verify.',
        impact: "Transforms authority-based persuasion into evidence-based argument."
      });
    }
    
    if (hasTimeline) {
      repairs.push({
        title: "Qualify timeline predictions",
        effort: "low",
        description: 'Add methodology or confidence intervals: "Based on [X trend], estimates suggest..." or "If current pace continues..."',
        impact: "Distinguishes informed projection from unfounded prediction."
      });
    }
    
    if (hasFalsePrecision) {
      repairs.push({
        title: "Cite sources for specific numbers",
        effort: "medium",
        description: 'Add attribution: "According to [source], 90% of..." or acknowledge estimates: "Roughly X%, though estimates vary."',
        impact: "Uncited precision triggers skepticism in sophisticated readers."
      });
    }
    
    if (hasTestimonial) {
      repairs.push({
        title: "Name sources or quantify anecdotes",
        effort: "medium",
        description: 'Either name the sources (with permission) or convert to data: "In conversations with 12 partners at AmLaw 100 firms..."',
        impact: "Stacked anonymous testimonials read as manufactured consensus."
      });
    }
    
    if (hasVagueAttribution) {
      repairs.push({
        title: "Replace vague sources with specific ones",
        effort: "medium",
        description: 'Change "some say" or "sources indicate" to named individuals, organizations, or published reports.',
        impact: "Vague attribution is unfalsifiable and reduces trust."
      });
    }
    
    if (hasInstitutionalProxy) {
      repairs.push({
        title: "Link to actual institutional research",
        effort: "medium",
        description: "Don't just say \"Harvard study\" — cite the specific paper, authors, and publication date with a link.",
        impact: "Institution name-dropping without citations is a credibility red flag."
      });
    }
    
    if (hasEmotional) {
      repairs.push({
        title: "Separate reaction from evidence",
        effort: "low",
        description: 'Personal amazement is fine to share, but pair it with objective metrics. "I was shocked—and the data confirms it: [specific evidence]."',
        impact: "Emotional framing is powerful but needs grounding to be credible."
      });
    }

    if (hasAnecdotal) {
      repairs.push({
        title: "Replace anecdotes with data",
        effort: "medium",
        description: 'Convert "a friend of mine saw..." into quantified observations with sample sizes and scope limitations.',
        impact: "Strengthens Evidence score by grounding claims in verifiable data rather than personal stories."
      });
    }
    
    if (hasHerdAuthority) {
      repairs.push({
        title: "Replace popularity with evidence",
        effort: "low",
        description: "Don't argue \"millions of people believe this\" — show why it's true regardless of how many believe it.",
        impact: "Argumentum ad populum is a logical fallacy that weakens your position."
      });
    }
    
    if (hasSelectiveExpertise) {
      repairs.push({
        title: "Stay in your lane or cite domain experts",
        effort: "medium",
        description: 'When making claims outside your expertise, cite actual domain experts rather than extending your own credentials.',
        impact: "Domain-crossing without warrant undermines credibility in all domains."
      });
    }
    
    if (hasAuthorityAssociation) {
      repairs.push({
        title: "Substantiate association claims",
        effort: "low",
        description: 'If claiming endorsement or partnership, provide specifics: who, when, what capacity, and ideally a verifiable link.',
        impact: "Name-dropping without substance suggests borrowed credibility."
      });
    }
    
    // Logical fallacy repairs
    if (hasFalseDichotomy) {
      repairs.push({
        title: "Acknowledge middle ground options",
        effort: "low",
        description: 'Reframe "either/or" statements to include nuanced alternatives. Reality rarely offers only two choices.',
        impact: "False dichotomies signal oversimplification and reduce credibility with analytical readers."
      });
    }
    
    if (hasSlipperySlope) {
      repairs.push({
        title: "Establish causal links in chain arguments",
        effort: "medium",
        description: "If arguing A leads to B leads to C, provide evidence for each link. Without proof, it's speculation.",
        impact: "Slippery slope without causation is fear-mongering, not analysis."
      });
    }
    
    if (hasStrawMan) {
      repairs.push({
        title: "Steelman opposing arguments",
        effort: "medium",
        description: 'Present the strongest version of opposing views, then address those. Mischaracterizing opponents weakens your position.',
        impact: "Straw man arguments signal inability to engage with real objections."
      });
    }
    
    if (hasCircularReasoning) {
      repairs.push({
        title: "Add independent supporting evidence",
        effort: "medium",
        description: "Ensure your conclusion is supported by evidence separate from your premise. \"It's true because it's true\" proves nothing.",
        impact: "Circular reasoning is a fundamental logic flaw that invalidates the argument."
      });
    }
    
    if (hasMotteBailey) {
      repairs.push({
        title: "Commit to your claims",
        effort: "low",
        description: 'State claims precisely from the start. Avoid bold statements you\'ll need to walk back with "I\'m just saying" or "not literally."',
        impact: "Motte-and-bailey patterns signal intellectual dishonesty and erode trust."
      });
    }

    if (hasExtractability) {
      repairs.push({
        title: "Qualify high-quotability statements",
        effort: "medium",
        description: "Add context-dependent language, hedging, or conditional framing to sentences that carry strong standalone meaning. Ensure key claims cannot be misrepresented when quoted in isolation.",
        impact: "Reduces headline distortion risk and selective citation exposure."
      });
    }
    
    if (hasDominance) {
      repairs.push({
        title: "Qualify forward-looking statements",
        effort: "low",
        description: 'Add disclaimers or conditional language: "We anticipate..." or "Based on current trajectory..."',
        impact: "Reduces Exposure score by signaling appropriate uncertainty."
      });
    }

    if (hasCausal) {
      repairs.push({
        title: "Add quantitative evidence to causal claims",
        effort: "medium",
        description: "Replace vague assertions with specific metrics: revenue growth %, unit sales, or market share data.",
        impact: "Raises Structural and Evidence scores by grounding claims in verifiable data."
      });
    }
    
    if (hasSuperlative) {
      repairs.push({
        title: "Replace superlatives with specifics",
        effort: "low",
        description: 'Convert words like "best," "leading," "unprecedented" into measurable comparisons.',
        impact: "Improves Evidence score and reduces hype flags."
      });
    }
  }
  
  if (repairs.length === 0) {
    repairs.push({
      title: "Add source citations",
      effort: "low",
      description: "Reference specific data sources, reports, or methodologies for key claims.",
      impact: "Strengthens Evidence score and overall credibility."
    });
  }
  
  return repairs.slice(0, Math.max(3, reasons.length));
};

// ── Inquiry Simulation — "If Reviewed" questions per reason code ─────────
export type InquiryQuestion = {
  reasonCode: string;
  category: "Documentation" | "Methodology" | "Representation" | "Timeline" | "Consistency" | "Attribution";
  question: string;
};

export const INQUIRY_MAP: Record<string, { category: InquiryQuestion["category"]; questions: string[] }> = {
  EXEC_CAUSAL_ASSERTION_NO_EVIDENCE: {
    category: "Documentation",
    questions: [
      "What empirical data or controlled analysis supports this causal relationship?",
      "Has an independent review confirmed the stated cause-and-effect mechanism?",
    ],
  },
  EXEC_FORWARD_DOMINANCE_CLAIM: {
    category: "Representation",
    questions: [
      "What basis exists for this forward-looking market position claim?",
      "Has this projection been reviewed against current competitive intelligence?",
    ],
  },
  EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: {
    category: "Documentation",
    questions: [
      "What measurable benchmark supports the use of superlative language here?",
      "Can a dated, verifiable source be provided for this characterization?",
    ],
  },
  EXEC_HISTORICAL_SHOCK_PARALLEL: {
    category: "Methodology",
    questions: [
      "What structural similarities justify the comparison to the referenced historical event?",
      "Has the analogy been reviewed for proportionality and factual accuracy?",
    ],
  },
  EXEC_ANECDOTAL_AS_EVIDENCE: {
    category: "Documentation",
    questions: [
      "Is the referenced anecdote representative of broader data, and can that data be produced?",
    ],
  },
  EXEC_FORECAST_SLOPE_ASSERTION: {
    category: "Methodology",
    questions: [
      "What model or methodology generated this projection?",
      "What assumptions underlie the stated growth rate, and have they been documented?",
      "Is the underlying model available for independent review?",
    ],
  },
  EXEC_SECTOR_SWEEP_GENERALIZATION: {
    category: "Representation",
    questions: [
      "Has sector-specific analysis been performed to support this cross-industry claim?",
      "What evidence distinguishes the stated impact across different industry segments?",
    ],
  },
  EXEC_INSIDER_AUTHORITY_ASSERTION: {
    category: "Attribution",
    questions: [
      "Can the claimed firsthand experience be substantiated with dated records or third-party corroboration?",
    ],
  },
  EXEC_TIMELINE_COMPRESSION: {
    category: "Timeline",
    questions: [
      "What implementation plan supports the stated timeline?",
      "Have comparable deployments been completed within this timeframe, and can references be provided?",
    ],
  },
  EXEC_UNFALSIFIABLE_FRAMING: {
    category: "Representation",
    questions: [
      "Under what conditions would this claim be considered incorrect?",
      "Has the assertion been framed in a way that permits independent verification?",
    ],
  },
  EXEC_EMOTIONAL_REACTION_AS_EVIDENCE: {
    category: "Documentation",
    questions: [
      "What objective data supports the conclusion beyond the reported emotional response?",
    ],
  },
  EXEC_FALSE_PRECISION: {
    category: "Methodology",
    questions: [
      "What measurement methodology produced this level of precision?",
      "What is the margin of error or confidence interval for this figure?",
    ],
  },
  EXEC_TESTIMONIAL_STACK: {
    category: "Attribution",
    questions: [
      "Can independent verification be provided for the referenced testimonials?",
      "Were these endorsements solicited, compensated, or editorially selected?",
    ],
  },
  EXEC_UNNAMED_EXPERT_APPEAL: {
    category: "Attribution",
    questions: [
      "Can the referenced expert or authority be identified by name and credential?",
      "What specific expertise qualifies the unnamed source on this subject?",
    ],
  },
  EXEC_CONSENSUS_MANUFACTURING: {
    category: "Documentation",
    questions: [
      "What survey, study, or systematic review supports the claimed consensus?",
      "How was the scope of agreement measured?",
    ],
  },
  EXEC_VAGUE_ATTRIBUTION: {
    category: "Attribution",
    questions: [
      "Can the attribution be made specific — including name, organization, date, and context?",
    ],
  },
  EXEC_INSTITUTIONAL_PROXY: {
    category: "Attribution",
    questions: [
      "Does the referenced institution formally endorse this position, and can official documentation be provided?",
    ],
  },
  EXEC_HERD_AUTHORITY: {
    category: "Representation",
    questions: [
      "Does the number of adopters constitute evidence of efficacy, or merely popularity?",
    ],
  },
  EXEC_SELECTIVE_EXPERTISE: {
    category: "Attribution",
    questions: [
      "Does the cited expert's domain of expertise align with the specific claim being made?",
    ],
  },
  EXEC_PHANTOM_STATISTIC: {
    category: "Documentation",
    questions: [
      "What is the original source of this statistic?",
      "Can the underlying dataset, sample size, and methodology be produced?",
    ],
  },
  EXEC_APPEAL_TO_CONSEQUENCE: {
    category: "Representation",
    questions: [
      "Is the stated consequence supported by documented precedent or modeled risk analysis?",
    ],
  },
  EXEC_AUTHORITY_BY_ASSOCIATION: {
    category: "Attribution",
    questions: [
      "Does the associated entity have a formal, documented relationship to the claim being made?",
    ],
  },
  EXEC_DISMISSIVE_LABELING: {
    category: "Representation",
    questions: [
      "Has the opposing position been engaged on its substantive merits rather than characterized by label?",
    ],
  },
  EXEC_FALSE_DICHOTOMY: {
    category: "Methodology",
    questions: [
      "Have alternative options beyond the two presented been considered and documented?",
    ],
  },
  EXEC_SLIPPERY_SLOPE: {
    category: "Methodology",
    questions: [
      "What evidence supports the claimed chain of consequences?",
      "Has each step in the projected escalation been independently validated?",
    ],
  },
  EXEC_STRAW_MAN: {
    category: "Representation",
    questions: [
      "Does the characterization of the opposing position accurately reflect its strongest form?",
    ],
  },
  EXEC_CIRCULAR_REASONING: {
    category: "Methodology",
    questions: [
      "Can the conclusion be supported by evidence independent of the premise it restates?",
    ],
  },
  EXEC_MOTTE_BAILEY: {
    category: "Representation",
    questions: [
      "Is the defensible claim being offered the same claim that was initially advanced?",
    ],
  },
  EXEC_MANUFACTURED_URGENCY: {
    category: "Timeline",
    questions: [
      "What business justification supports the stated deadline independent of the cost-of-delay framing?",
      "Has the cost-of-delay figure been validated by an independent financial review?",
      "What analysis supports the claim that delay creates the specific harm described?",
    ],
  },
  EXEC_SCORING_WITHOUT_METHODOLOGY: {
    category: "Methodology",
    questions: [
      "What scoring framework, weighting system, or evaluation criteria produced this ranking?",
      "Has the methodology been reviewed by a qualified independent party?",
    ],
  },
  EXEC_ROI_DECISION_DRIVER: {
    category: "Methodology",
    questions: [
      "What source data and calculation methodology underlie the projected return figures?",
      "Have these projections been reviewed by finance or an independent party?",
      "What assumptions drive the model, and what is the sensitivity to those assumptions?",
    ],
  },
  EXEC_MODEL_OUTPUT_AS_FACT: {
    category: "Methodology",
    questions: [
      "Is this figure the output of a model, and if so, what are the model's documented limitations?",
      "Has the model been validated against actual outcomes?",
    ],
  },
  EXEC_INTERNAL_CONTRADICTION: {
    category: "Consistency",
    questions: [
      "How does the document reconcile the opposing directional claims identified on the same subject?",
      "Which of the conflicting statements reflects the current factual position?",
      "Has an internal review confirmed that both claims cannot simultaneously be accurate as stated?",
    ],
  },
  EXEC_EXTRACTABILITY_RISK: {
    category: "Representation",
    questions: [
      "Have high-quotability statements been qualified with sufficient context to prevent misrepresentation if cited in isolation?",
      "Has the document been reviewed for statements that retain strong standalone meaning when extracted from surrounding context?",
    ],
  },
};

export const getInquiryQuestions = (reasons: ExecEvaluation["reasons"]): InquiryQuestion[] => {
  const questions: InquiryQuestion[] = [];
  // Only generate for HIGH and CRITICAL
  const qualifying = reasons.filter(r => r.severity === "HIGH" || r.severity === "CRITICAL");
  
  for (const reason of qualifying) {
    const mapping = INQUIRY_MAP[reason.code];
    if (!mapping) continue;
    for (const q of mapping.questions) {
      questions.push({
        reasonCode: reason.code,
        category: mapping.category,
        question: q,
      });
    }
  }
  return questions;
};

export const cleanPhraseForMatching = (phrase: string): string => {
  return phrase
    .replace(/^\.{2,}/g, '')
    .replace(/\.{2,}$/g, '')
    .replace(/…/g, '')
    .replace(/\s+/g, ' ')
    .trim();
};

/** Clean evidence text for DISPLAY: trim leading/trailing partial words, capitalize first letter */
export const cleanEvidenceForDisplay = (raw: string): string => {
  if (!raw || raw.length === 0) return raw;
  let s = raw.replace(/…/g, '').replace(/\s+/g, ' ').trim();
  
  // Trim leading partial word: if starts with lowercase letter, remove up to first space
  // This handles engine context slicing that cuts mid-word (e.g., "n the pilot program" → "the pilot program")
  if (s.length > 0 && /^[a-z]/.test(s)) {
    const firstSpace = s.indexOf(' ');
    if (firstSpace > 0 && firstSpace < 30) {
      s = s.substring(firstSpace + 1);
    }
  }
  
  // Also trim leading partial word if starts with a digit followed by non-numeric fragment
  // (e.g., "7 million in efficiency" from "...8.7 million" cut)
  if (s.length > 0 && /^\d+\s+[a-z]/.test(s) && !/^\d{4}/.test(s)) {
    const firstSpace = s.indexOf(' ');
    if (firstSpace > 0 && firstSpace <= 4) {
      s = s.substring(firstSpace + 1);
    }
  }
  
  // Trim trailing incomplete text: if doesn't end with sentence punctuation,
  // find the last sentence-ending punctuation and trim there
  if (s.length > 0 && !/[.!?]["'\u201D)\]]*\s*$/.test(s)) {
    // Look for last sentence boundary
    const sentenceEndMatch = s.match(/^([\s\S]*[.!?])(?:\s|$)/);
    if (sentenceEndMatch && sentenceEndMatch[1].length >= s.length * 0.4) {
      // Found a sentence boundary that preserves at least 40% of the text
      s = sentenceEndMatch[1];
    } else {
      // No good sentence boundary — trim trailing partial word
      const lastSpace = s.lastIndexOf(' ');
      if (lastSpace > 0) {
        const lastWord = s.substring(lastSpace + 1);
        // Trim if last word doesn't look complete (no ending punctuation)
        if (lastWord.length <= 16 && !/[.!?,;:)\]"']$/.test(lastWord)) {
          s = s.substring(0, lastSpace) + '…';
        }
      }
    }
  }
  
  // Capitalize first letter
  if (s.length > 0) {
    s = s.charAt(0).toUpperCase() + s.slice(1);
  }
  
  return s;
};

/** Extract the best matching core from an evidence string for highlight matching */
export const extractCorePhrase = (evidence: string): string => {
  let s = cleanPhraseForMatching(evidence);
  
  // Trim leading partial word (lowercase start = mid-word cut from engine)
  if (s.length > 0 && /^[a-z]/.test(s)) {
    const firstSpace = s.indexOf(' ');
    if (firstSpace > 0 && firstSpace < 20) {
      s = s.substring(firstSpace + 1);
    }
  }
  
  // Trim trailing partial word: if doesn't end with sentence punctuation
  if (s.length > 0 && !/[.!?]$/.test(s)) {
    // Try to find last sentence boundary
    const sentenceEndMatch = s.match(/^([\s\S]*[.!?])/);
    if (sentenceEndMatch && sentenceEndMatch[1].length >= s.length * 0.5) {
      s = sentenceEndMatch[1];
    } else {
      const lastSpace = s.lastIndexOf(' ');
      const lastWord = s.substring(lastSpace + 1);
      if (lastWord.length <= 10 && lastSpace > 0) {
        s = s.substring(0, lastSpace);
      }
    }
  }
  
  return s;
};

export const highlightPhrases = (text: string, phrases: string[]) => {
  if (!phrases || phrases.length === 0) return [{ text, highlighted: false }];
  
  const highlights: Array<{ start: number; end: number }> = [];
  
  phrases.forEach(rawPhrase => {
    const phrase = cleanPhraseForMatching(rawPhrase);
    if (phrase.length < 10) return;
    
    const lowerText = text.toLowerCase();
    const lowerPhrase = phrase.toLowerCase();
    
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      highlights.push({ start: pos, end: pos + phrase.length });
      pos += phrase.length;
    }
    
    if (highlights.length === 0 && phrase.length > 30) {
      const midStart = Math.floor(phrase.length * 0.2);
      const midEnd = Math.floor(phrase.length * 0.8);
      const midPhrase = phrase.substring(midStart, midEnd).toLowerCase();
      
      pos = 0;
      while ((pos = lowerText.indexOf(midPhrase, pos)) !== -1) {
        const expandStart = Math.max(0, pos - midStart);
        const expandEnd = Math.min(text.length, pos + midPhrase.length + (phrase.length - midEnd));
        highlights.push({ start: expandStart, end: expandEnd });
        pos += midPhrase.length;
      }
    }
  });
  
  if (highlights.length === 0) return [{ text, highlighted: false }];
  
  highlights.sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  highlights.forEach(h => {
    if (merged.length === 0 || h.start > merged[merged.length - 1].end + 5) {
      merged.push(h);
    } else {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, h.end);
    }
  });
  
  const segments: Array<{ text: string; highlighted: boolean }> = [];
  let lastEnd = 0;
  merged.forEach(h => {
    if (h.start > lastEnd) {
      segments.push({ text: text.slice(lastEnd, h.start), highlighted: false });
    }
    segments.push({ text: text.slice(h.start, h.end), highlighted: true });
    lastEnd = h.end;
  });
  if (lastEnd < text.length) {
    segments.push({ text: text.slice(lastEnd), highlighted: false });
  }
  
  return segments;
};

// Highlight dates in text
export const highlightDatesInText = (text: string, dates: string[]) => {
  if (!dates || dates.length === 0) return [{ text, highlighted: false }];
  
  const highlights: Array<{ start: number; end: number }> = [];
  
  dates.forEach(date => {
    const lowerText = text.toLowerCase();
    const lowerDate = date.toLowerCase();
    
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerDate, pos)) !== -1) {
      highlights.push({ start: pos, end: pos + date.length });
      pos += date.length;
    }
  });
  
  if (highlights.length === 0) return [{ text, highlighted: false }];
  
  highlights.sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number }> = [];
  highlights.forEach(h => {
    if (merged.length === 0 || h.start > merged[merged.length - 1].end) {
      merged.push(h);
    } else {
      merged[merged.length - 1].end = Math.max(merged[merged.length - 1].end, h.end);
    }
  });
  
  const segments: Array<{ text: string; highlighted: boolean }> = [];
  let lastEnd = 0;
  merged.forEach(h => {
    if (h.start > lastEnd) {
      segments.push({ text: text.slice(lastEnd, h.start), highlighted: false });
    }
    segments.push({ text: text.slice(h.start, h.end), highlighted: true });
    lastEnd = h.end;
  });
  if (lastEnd < text.length) {
    segments.push({ text: text.slice(lastEnd), highlighted: false });
  }
  
  return segments;
};

// ── Document Map — canonical paragraph/sentence index ────────────────

export type DocumentMapParagraph = {
  paragraph_index: number;
  text: string;
  normalized_text: string;
};

export type DocumentMapSentence = {
  paragraph_index: number;
  sentence_index: number;
  text: string;
  normalized_text: string;
  char_start: number;
  char_end: number;
};

export type DocumentMap = {
  paragraphs: DocumentMapParagraph[];
  sentences: DocumentMapSentence[];
};

function normalizeText(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Split a paragraph into sentences deterministically.
 * Handles abbreviations (Mr., Dr., U.S., etc.) and avoids splitting on decimals.
 */
function splitSentences(text: string): string[] {
  // Sentence-ending punctuation followed by whitespace and an uppercase letter or end
  const parts: string[] = [];
  // Use a regex that splits on .!? followed by space+uppercase, but avoids common abbreviations
  const abbrevPattern = /(?:Mr|Mrs|Ms|Dr|Prof|Inc|Corp|Ltd|Jr|Sr|St|vs|etc|U\.S|e\.g|i\.e|a\.m|p\.m)\.\s*/g;
  // Replace abbreviations with placeholders
  const placeholders: string[] = [];
  let protected_ = text.replace(abbrevPattern, (match) => {
    placeholders.push(match);
    return `\x00ABBR${placeholders.length - 1}\x00`;
  });

  // Also protect decimals like 26.8
  const decimalPlaceholders: string[] = [];
  protected_ = protected_.replace(/(\d)\.(\d)/g, (_match, d1, d2) => {
    decimalPlaceholders.push(`${d1}.${d2}`);
    return `\x00DEC${decimalPlaceholders.length - 1}\x00`;
  });

  // Split on sentence boundaries
  const raw = protected_.split(/(?<=[.!?])\s+(?=[A-Z\x00])/);

  for (const chunk of raw) {
    // Restore placeholders
    let restored = chunk;
    restored = restored.replace(/\x00ABBR(\d+)\x00/g, (_m, idx) => placeholders[parseInt(idx)]);
    restored = restored.replace(/\x00DEC(\d+)\x00/g, (_m, idx) => decimalPlaceholders[parseInt(idx)]);
    const trimmed = restored.trim();
    if (trimmed.length > 0) {
      parts.push(trimmed);
    }
  }

  return parts;
}

/**
 * Build a deterministic document map from input text.
 * Same input always produces identical output.
 */
export function buildDocumentMap(text: string): DocumentMap {
  const rawParagraphs = text.split(/\n\s*\n/);
  const paragraphs: DocumentMapParagraph[] = [];
  const sentences: DocumentMapSentence[] = [];
  let offset = 0;

  for (let i = 0; i < rawParagraphs.length; i++) {
    const raw = rawParagraphs[i];
    const startOffset = text.indexOf(raw, offset);
    const trimmed = raw.trim();

    if (trimmed.length === 0) {
      offset = startOffset + raw.length;
      continue;
    }

    const pIdx = paragraphs.length;
    paragraphs.push({
      paragraph_index: pIdx,
      text: trimmed,
      normalized_text: normalizeText(trimmed),
    });

    // Split paragraph into sentences and track char positions in original text
    const paraSentences = splitSentences(trimmed);
    let sentenceOffset = 0;
    for (let si = 0; si < paraSentences.length; si++) {
      const sent = paraSentences[si];
      const localPos = trimmed.indexOf(sent, sentenceOffset);
      // Calculate position in the leading-whitespace-trimmed area
      const trimStart = text.indexOf(trimmed, startOffset);
      const charStart = trimStart + localPos;
      const charEnd = charStart + sent.length;

      sentences.push({
        paragraph_index: pIdx,
        sentence_index: si,
        text: sent,
        normalized_text: normalizeText(sent),
        char_start: charStart,
        char_end: charEnd,
      });

      sentenceOffset = localPos + sent.length;
    }

    offset = startOffset + raw.length;
  }

  return { paragraphs, sentences };
}

// ── Enriched inline highlighting with reason-code tooltips ──────────

export type EnrichedSpan = {
  phrase: string;
  code: string;
  severity: "LOW" | "MED" | "HIGH" | "CRITICAL";
  severityRaw: number;
  why: string;
  tags: string[];
  occurrenceId?: string;
  userLabel?: string;
};

export type RichSegment = {
  text: string;
  highlighted: boolean;
  spans?: EnrichedSpan[];  // all reason codes that overlap this segment
};

/**
 * Return the occurrence's text directly — the data layer is responsible
 * for setting occurrence.text = document.slice(start, end).
 */
function resolveOccurrenceText(occ: { text: string; start: number; end: number }): string {
  return occ.text;
}

export const buildEnrichedSpans = (reasons: ExecEvaluation["reasons"], documentMap?: DocumentMap): EnrichedSpan[] => {
  const spans: EnrichedSpan[] = [];
  reasons.forEach(r => {
    // Prefer occurrences (Phase 1) over raw evidence strings
    if (r.occurrences && r.occurrences.length > 0) {
      r.occurrences.forEach(occ => {
        if (process.env.NODE_ENV !== "production" && !occ.text) {
          throw new Error(`[buildEnrichedSpans] occurrence ${occ.id} for code ${r.code} is missing .text — data layer must populate this`);
        }
        if (process.env.NODE_ENV !== "production" && occ.repair) {
          validateRepairSuggestion(occ.repair, occ, r.code);
        }
        const resolvedText = resolveOccurrenceText(occ);
        const cleaned = cleanPhraseForMatching(resolvedText);
        if (cleaned.length < 10) return;

        const core = extractCorePhrase(resolvedText);

        spans.push({
          phrase: cleaned,
          code: r.code,
          severity: r.severity,
          severityRaw: r.severity_raw,
          why: r.why,
          tags: r.tags || [],
          occurrenceId: occ.id,
          userLabel: r.userLabel,
        });

        if (core.length >= 10 && core !== cleaned && Math.abs(core.length - cleaned.length) > 3) {
          spans.push({
            phrase: core,
            code: r.code,
            severity: r.severity,
            severityRaw: r.severity_raw,
            why: r.why,
            tags: r.tags || [],
            occurrenceId: occ.id,
            userLabel: r.userLabel,
          });
        }
      });
    } else {
      // Fallback: build from evidence strings (pre-Phase 1 data)
      (r.evidence || []).forEach((ev, evIdx) => {
        const cleaned = cleanPhraseForMatching(ev);
        if (cleaned.length < 10) return;

        const core = extractCorePhrase(ev);

        spans.push({
          phrase: cleaned,
          code: r.code,
          severity: r.severity,
          severityRaw: r.severity_raw,
          why: r.why,
          tags: r.tags || [],
          occurrenceId: `occ-${r.code}-${evIdx}`,
          userLabel: r.userLabel,
        });

        if (core.length >= 10 && core !== cleaned && Math.abs(core.length - cleaned.length) > 3) {
          spans.push({
            phrase: core,
            code: r.code,
            severity: r.severity,
            severityRaw: r.severity_raw,
            why: r.why,
            tags: r.tags || [],
            occurrenceId: `occ-${r.code}-${evIdx}`,
            userLabel: r.userLabel,
          });
        }
      });
    }
  });
  return spans;
};

// Active severity colors — updated at render time
export let severityColors = getSeverityColors(darkColors);

export const highlightPhrasesRich = (text: string, enrichedSpans: EnrichedSpan[]): RichSegment[] => {
  if (!enrichedSpans || enrichedSpans.length === 0) return [{ text, highlighted: false }];

  const lowerText = text.toLowerCase();
  const hits: Array<{ start: number; end: number; span: EnrichedSpan }> = [];

  enrichedSpans.forEach(es => {
    const lowerPhrase = es.phrase.toLowerCase();
    let pos = 0;
    let foundExact = false;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      hits.push({ start: pos, end: pos + es.phrase.length, span: es });
      pos += es.phrase.length;
      foundExact = true;
    }
    
    if (!foundExact && es.phrase.length > 30) {
      // Fallback 1: try middle 60% chunk
      const midStart = Math.floor(es.phrase.length * 0.2);
      const midEnd = Math.floor(es.phrase.length * 0.8);
      const midPhrase = es.phrase.substring(midStart, midEnd).toLowerCase();
      pos = 0;
      let foundMid = false;
      while ((pos = lowerText.indexOf(midPhrase, pos)) !== -1) {
        const expandStart = Math.max(0, pos - midStart);
        const expandEnd = Math.min(text.length, pos + midPhrase.length + (es.phrase.length - midEnd));
        hits.push({ start: expandStart, end: expandEnd, span: es });
        pos += midPhrase.length;
        foundMid = true;
      }
      
      // Fallback 2: try individual sentences from the evidence
      if (!foundMid) {
        const sentences = es.phrase.split(/(?<=[.!?])\s+/).filter(s => s.length >= 15);
        for (const sentence of sentences) {
          const lowerSentence = sentence.toLowerCase().trim();
          pos = 0;
          while ((pos = lowerText.indexOf(lowerSentence, pos)) !== -1) {
            hits.push({ start: pos, end: pos + sentence.length, span: es });
            pos += sentence.length;
          }
        }
      }
    }
  });

  if (hits.length === 0) return [{ text, highlighted: false }];

  // Expand hits to word boundaries — engine context slicing often cuts mid-word
  hits.forEach(h => {
    // Expand start backward to word boundary
    while (h.start > 0 && text[h.start - 1] !== ' ' && text[h.start - 1] !== '\n') {
      h.start--;
    }
    // Expand end forward to word boundary
    while (h.end < text.length && text[h.end] !== ' ' && text[h.end] !== '\n') {
      h.end++;
    }
  });

  // Merge overlapping ranges, collecting all spans that contributed
  hits.sort((a, b) => a.start - b.start);
  const merged: Array<{ start: number; end: number; spans: EnrichedSpan[] }> = [];
  hits.forEach(h => {
    const last = merged[merged.length - 1];
    if (last && h.start <= last.end + 5) {
      last.end = Math.max(last.end, h.end);
      if (!last.spans.some(s => s.code === h.span.code && s.phrase === h.span.phrase)) {
        last.spans.push(h.span);
      }
    } else {
      merged.push({ start: h.start, end: h.end, spans: [h.span] });
    }
  });

  // Sort spans within each merged region by severity (highest first)
  const sevOrder = { CRITICAL: 0, HIGH: 1, MED: 2, LOW: 3 };
  merged.forEach(m => m.spans.sort((a, b) => (sevOrder[a.severity] ?? 3) - (sevOrder[b.severity] ?? 3)));

  const segments: RichSegment[] = [];
  let lastEnd = 0;
  merged.forEach(m => {
    if (m.start > lastEnd) {
      segments.push({ text: text.slice(lastEnd, m.start), highlighted: false });
    }
    segments.push({ text: text.slice(m.start, m.end), highlighted: true, spans: m.spans });
    lastEnd = m.end;
  });
  if (lastEnd < text.length) {
    segments.push({ text: text.slice(lastEnd), highlighted: false });
  }

  return segments;
};

export const generateScoreBullets = (reasons: ExecEvaluation["reasons"], scoreType: "structural" | "evidence" | "exposure", lens: "EXEC" | "COMPLIANCE" | "CONTRACT") => {
  const bullets: string[] = [];
  
  if (lens === "COMPLIANCE") {
    if (scoreType === "structural") {
      if (reasons.some(r => r.code.includes("CAUSAL"))) bullets.push("Compliance claims lack supporting documentation");
      if (reasons.length === 0) bullets.push("Claim structure analyzed for regulatory risk");
      if (bullets.length === 0) bullets.push("Regulatory language patterns assessed");
    } else if (scoreType === "evidence") {
      if (reasons.some(r => r.code.includes("NO_EVIDENCE") || r.code.includes("UNSUPPORTED"))) bullets.push("Missing proof artifacts for compliance assertions");
      if (bullets.length === 0) bullets.push("Certification and attestation evidence evaluated");
    } else if (scoreType === "exposure") {
      if (reasons.some(r => r.severity === "CRITICAL")) bullets.push("High regulatory exposure detected");
      if (reasons.some(r => r.code.includes("COMPLIANCE"))) bullets.push("Potential misrepresentation risk");
      if (bullets.length === 0) bullets.push("Regulatory enforcement exposure evaluated");
    }
  } else {
    if (scoreType === "structural") {
      if (reasons.some(r => r.code.includes("CAUSAL"))) bullets.push("Causal claims detected without supporting evidence");
      if (reasons.some(r => r.code.includes("FORWARD") || r.code.includes("DOMINANCE"))) bullets.push("Forward-looking assertions may need qualification");
      if (reasons.some(r => r.code.includes("SLOPE") || r.code.includes("FORECAST"))) bullets.push("Extrapolation detected without slope justification");
      if (reasons.some(r => r.code.includes("SECTOR_SWEEP"))) bullets.push("Multi-sector generalization without domain analysis");
      if (reasons.some(r => r.code.includes("UNFALSIFIABLE"))) bullets.push("Pre-emptive dismissal weakens argument structure");
      if (reasons.some(r => r.code.includes("CONSENSUS_MANUFACTURING"))) bullets.push("False consensus claims undermine structural credibility");
      if (reasons.some(r => r.code.includes("DISMISSIVE_LABELING"))) bullets.push("Ad hominem labeling replaces substantive argument");
      if (reasons.some(r => r.code.includes("SELECTIVE_EXPERTISE"))) bullets.push("Domain-crossing without warrant detected");
      if (reasons.some(r => r.code.includes("FALSE_DICHOTOMY"))) bullets.push("False dichotomy forces binary thinking");
      if (reasons.some(r => r.code.includes("STRAW_MAN"))) bullets.push("Straw man misrepresents opposing view");
      if (reasons.some(r => r.code.includes("CIRCULAR_REASONING"))) bullets.push("Circular reasoning detected—conclusion assumes premise");
      if (reasons.some(r => r.code.includes("MOTTE_BAILEY"))) bullets.push("Motte-and-bailey retreat pattern detected");
      if (bullets.length === 0) bullets.push("Argument structure analyzed");
    } else if (scoreType === "evidence") {
      if (reasons.some(r => r.code.includes("NO_EVIDENCE") || r.code.includes("UNSUPPORTED"))) bullets.push("Some claims lack verifiable support");
      if (reasons.some(r => r.code.includes("SUPERLATIVE") || r.code.includes("HYPE"))) bullets.push("Superlative language without data");
      if (reasons.some(r => r.code.includes("ANECDOTAL"))) bullets.push("Anecdotal evidence substituted for data");
      if (reasons.some(r => r.code.includes("INSIDER_AUTHORITY"))) bullets.push("Insider claims without external verification");
      if (reasons.some(r => r.code.includes("EMOTIONAL"))) bullets.push("Emotional reaction used as evidence");
      if (reasons.some(r => r.code.includes("FALSE_PRECISION"))) bullets.push("Uncited precision creates false rigor");
      if (reasons.some(r => r.code.includes("TESTIMONIAL"))) bullets.push("Stacked testimonials simulate trend data");
      if (reasons.some(r => r.code.includes("UNNAMED_EXPERT"))) bullets.push("Appeals to unnamed experts without citation");
      if (reasons.some(r => r.code.includes("PHANTOM_STATISTIC"))) bullets.push("Statistics cited without source attribution");
      if (reasons.some(r => r.code.includes("VAGUE_ATTRIBUTION"))) bullets.push("Vague sourcing obscures claim origins");
      if (reasons.some(r => r.code.includes("INSTITUTIONAL_PROXY"))) bullets.push("Institution names invoked without specific research");
      if (reasons.some(r => r.code.includes("HERD_AUTHORITY"))) bullets.push("Popularity used as evidence of truth");
      if (bullets.length === 0) bullets.push("Evidence quality assessed");
    } else if (scoreType === "exposure") {
      if (reasons.some(r => r.severity === "CRITICAL")) bullets.push("Critical severity flags raised");
      if (reasons.some(r => r.code.includes("DOMINANCE"))) bullets.push("Market dominance language detected");
      if (reasons.some(r => r.code.includes("FORWARD"))) bullets.push("Forward-looking statement risk");
      if (reasons.some(r => r.code.includes("HISTORICAL_SHOCK"))) bullets.push("Crisis analogy creates emotional urgency");
      if (reasons.some(r => r.code.includes("SLOPE"))) bullets.push("Inevitability framing increases exposure");
      if (reasons.some(r => r.code.includes("TIMELINE"))) bullets.push("Unqualified timeline creates commitment risk");
      if (reasons.some(r => r.code.includes("UNFALSIFIABLE"))) bullets.push("Dismissive framing invites scrutiny");
      if (reasons.some(r => r.code.includes("APPEAL_TO_CONSEQUENCE"))) bullets.push("Fear-based persuasion indicates weak evidence");
      if (reasons.some(r => r.code.includes("AUTHORITY_BY_ASSOCIATION"))) bullets.push("Borrowed credibility through association claims");
      if (reasons.some(r => r.code.includes("SLIPPERY_SLOPE"))) bullets.push("Slippery slope argument lacks causal proof");
      if (reasons.some(r => r.code.includes("FALSE_DICHOTOMY"))) bullets.push("Binary framing oversimplifies complex issue");
      if (bullets.length === 0) bullets.push("Narrative exposure evaluated");
    }
  }
  
  return bullets.slice(0, 2);
};

/* ══════════════════════════════════════════════════════════════════════
   VERDICT-FIRST UI COMPONENTS — v0.8.0 Restructure
   ══════════════════════════════════════════════════════════════════════ */

export const PLAIN_ENGLISH: Record<
  string,
  { label: string; description: string; repair: string[] }
> = {
  EXEC_CAUSAL_ASSERTION_NO_EVIDENCE: {
    label: "Unsupported cause-and-effect claim",
    description: "States that one thing caused another without providing evidence for the connection.",
    repair: [
      'Add source data: "Based on [study/report], X led to Y"',
      'Add qualifier: "This suggests a relationship between…"',
    ],
  },
  EXEC_FORWARD_DOMINANCE_CLAIM: {
    label: "Unqualified market dominance prediction",
    description: "Predicts a company or technology will dominate, disrupt, or replace competitors without basis.",
    repair: [
      'Add hedge: "We anticipate…" or "Based on current trajectory…"',
      "Cite comparable precedent or market data",
    ],
  },
  EXEC_SUPERLATIVE_WITHOUT_EVIDENCE: {
    label: "Superlative language without proof",
    description: 'Uses words like "best," "revolutionary," or "unprecedented" without measurable comparison.',
    repair: [
      'Replace with specifics: "fastest in benchmark X" instead of "fastest"',
      "Add comparative data or third-party ranking",
    ],
  },
  EXEC_HISTORICAL_SHOCK_PARALLEL: {
    label: "Crisis analogy used for emotional leverage",
    description: "Compares current situation to COVID, 2008, or other crises to create urgency without establishing equivalence.",
    repair: [
      "Remove the comparison, or establish explicit structural parallels",
      'Add qualifier: "While not equivalent in scale…"',
    ],
  },
  EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION: {
    label: "Personal anecdote used as evidence",
    description: 'Uses "a friend of mine" or "from what I\'ve seen" as proof for a broader claim.',
    repair: [
      "Replace with quantified data or survey results",
      'Scope the claim: "In one instance…" rather than generalizing',
    ],
  },
  EXEC_FORECAST_SLOPE_ASSERTION: {
    label: "Growth projection without basis",
    description: "Claims exponential, hockey-stick, or accelerating growth without citing a model or methodology.",
    repair: [
      'Add methodology: "Based on [model/trend analysis]…"',
      "Acknowledge friction, adoption barriers, or uncertainty",
    ],
  },
  EXEC_SECTOR_SWEEP_GENERALIZATION: {
    label: "Blanket claim across all industries",
    description: 'States something will affect "every industry" or "all professions" without sector-specific analysis.',
    repair: [
      "Narrow to specific sectors with distinct analysis for each",
      'Add qualifier: "In sectors where [condition] applies…"',
    ],
  },
  EXEC_INSIDER_AUTHORITY_SUBSTITUTION: {
    label: "Personal authority used instead of evidence",
    description: 'Relies on "I\'ve been in this space for 20 years" instead of verifiable external data.',
    repair: [
      "Pair insider perspective with external sources",
      'Convert to: "Industry data from [source] confirms…"',
    ],
  },
  EXEC_TIMELINE_ASSERTION_NO_BASIS: {
    label: "Specific timeline without methodology",
    description: 'Predicts "within 5 years" or "by 2028" without explaining what model produced the estimate.',
    repair: [
      'Add basis: "Based on [adoption curve / rollout plan]…"',
      'Add range: "Between 3–7 years, depending on…"',
    ],
  },
  EXEC_UNFALSIFIABLE_DISMISSAL: {
    label: "Pre-emptive dismissal of disagreement",
    description: 'Uses "anyone who disagrees hasn\'t been paying attention" to shut down debate rather than present evidence.',
    repair: [
      "Delete the dismissal entirely — let evidence speak",
      "Engage with the strongest counterargument directly",
    ],
  },
  EXEC_EMOTIONAL_REACTION_AS_EVIDENCE: {
    label: "Emotional reaction presented as proof",
    description: 'Uses "it blew my mind" or "something clicked" as the basis for a factual claim.',
    repair: [
      'Separate reaction from evidence: "I was impressed — and the data confirms it: [evidence]"',
      "Lead with the objective finding, mention reaction secondarily",
    ],
  },
  EXEC_FALSE_PRECISION: {
    label: "Specific number without source",
    description: "Cites a precise percentage or figure without attributing it to a study, dataset, or methodology.",
    repair: [
      'Add source: "According to [source], 73% of…"',
      'Add qualifier: "Approximately" or "Estimated at"',
    ],
  },
  EXEC_TESTIMONIAL_STACK: {
    label: "Stacked personal endorsements as proof",
    description: 'Uses "everyone I know" or "my colleagues all agree" to simulate consensus.',
    repair: [
      "Replace with quantified survey or formal feedback",
      'Name specific sources (with permission) or convert to: "In conversations with 12 partners…"',
    ],
  },
  EXEC_UNNAMED_EXPERT_APPEAL: {
    label: "Appeal to unnamed experts",
    description: 'Says "experts say" or "studies show" without naming who or which studies.',
    repair: [
      'Name the expert: "According to Dr. [Name], [Title] at [Institution]…"',
      "Cite the specific study with authors, date, and publication",
    ],
  },
  EXEC_CONSENSUS_MANUFACTURING: {
    label: "False consensus claimed",
    description: 'Asserts "everyone knows" or "it\'s widely accepted" without evidence that consensus actually exists.',
    repair: [
      "Cite a specific survey, meta-analysis, or poll",
      'Replace with qualified language: "A growing number of analysts suggest…"',
    ],
  },
  EXEC_VAGUE_ATTRIBUTION: {
    label: "Source too vague to verify",
    description: 'Uses "some say," "sources indicate," or "reportedly" — impossible to fact-check.',
    repair: [
      "Name the source, organization, and date",
      "If source is confidential, state that explicitly and describe their qualifications",
    ],
  },
  EXEC_INSTITUTIONAL_PROXY: {
    label: "Institution name used without citation",
    description: 'Drops "Harvard study" or "Stanford researchers" without linking to the actual paper.',
    repair: [
      "Cite: authors, title, publication, year, and link",
      "If paraphrasing, specify which finding you're referencing",
    ],
  },
  EXEC_HERD_AUTHORITY: {
    label: "Popularity used as proof of truth",
    description: 'Argues "millions of people use it" or "it went viral" as evidence the claim is correct.',
    repair: [
      "Replace popularity metrics with efficacy or quality evidence",
      "Acknowledge that adoption ≠ validation",
    ],
  },
  EXEC_SELECTIVE_EXPERTISE: {
    label: "Expertise claimed outside own domain",
    description: "Uses credentials in one field to make authoritative claims in an unrelated area.",
    repair: [
      "Cite domain-specific experts for out-of-lane claims",
      'Scope: "From my background in [X], I observe… but the evidence from [Y field] suggests…"',
    ],
  },
  EXEC_PHANTOM_STATISTIC: {
    label: "Statistic cited without source",
    description: 'States "73% of businesses" or "9 out of 10 experts" with no attribution.',
    repair: [
      'Provide the source: "[Organization], [Year]: [Finding]"',
      "If the number is an estimate, label it as such",
    ],
  },
  EXEC_APPEAL_TO_CONSEQUENCE: {
    label: "Fear of consequences used instead of evidence",
    description: 'Argues "you\'ll regret it" or "history will judge" rather than presenting supporting facts.',
    repair: [
      "Remove the threat — present evidence and let the reader decide",
      "If consequence is real, cite precedent or risk analysis",
    ],
  },
  EXEC_AUTHORITY_BY_ASSOCIATION: {
    label: "Credibility borrowed through name-dropping",
    description: 'Claims "backed by" or "as seen on" without substantiating the relationship.',
    repair: [
      "Specify the nature and date of the association",
      "Provide a verifiable link or reference",
    ],
  },
  EXEC_DISMISSIVE_LABELING: {
    label: "Opposition dismissed with labels, not arguments",
    description: 'Uses terms like "conspiracy theorist" or "denier" instead of engaging with counterarguments.',
    repair: [
      "Engage with the strongest version of the opposing argument",
      "Replace the label with a specific factual rebuttal",
    ],
  },
  EXEC_FALSE_DICHOTOMY: {
    label: "Complex issue forced into two choices",
    description: 'Frames as "either X or Y" when other options exist.',
    repair: [
      'Acknowledge alternatives: "Options include X, Y, and Z…"',
      'Reframe: "While X is one path, we should also consider…"',
    ],
  },
  EXEC_SLIPPERY_SLOPE: {
    label: "Chain of consequences assumed without proof",
    description: "Argues that A will inevitably lead to B, C, D without establishing causal links.",
    repair: [
      "Provide evidence for each step in the chain",
      'Add probability language: "This could lead to… if [conditions]"',
    ],
  },
  EXEC_STRAW_MAN: {
    label: "Opposing view misrepresented then dismissed",
    description: "Restates an opponent's argument in weaker terms, then attacks the weakened version.",
    repair: [
      "Present the strongest version of the opposing view (steelman)",
      "Quote the actual opposing argument before responding",
    ],
  },
  EXEC_CIRCULAR_REASONING: {
    label: "Conclusion assumed in the premise",
    description: 'The argument proves itself: "It\'s true because it is" with no independent evidence.',
    repair: [
      "Add independent supporting evidence",
      "Identify and break the circular dependency in the argument",
    ],
  },
  EXEC_MOTTE_BAILEY: {
    label: "Bold claim walked back when challenged",
    description: 'Makes a strong assertion, then retreats to a weaker one with "I\'m just saying" or "not literally."',
    repair: [
      "State the precise claim from the start",
      "If hedging is needed, build it into the original statement",
    ],
  },
  EXEC_MANUFACTURED_URGENCY: {
    label: "Artificial time pressure to force a decision",
    description: "Combines deadline language, cost-of-delay framing, and an action request to manufacture urgency.",
    repair: [
      "Separate the deadline justification from the cost-of-delay claim",
      "Validate the deadline independently — is there a real external driver?",
    ],
  },
  EXEC_SCORING_WITHOUT_METHODOLOGY: {
    label: "Scoring or ranking with no disclosed method",
    description: "Presents scores, ratings, or rankings without explaining the criteria, weights, or evaluators.",
    repair: [
      "Disclose: methodology, weights, sample size, evaluator credentials",
      'Add: "Scored using [framework] with [N] evaluators"',
    ],
  },
  EXEC_ROI_DECISION_DRIVER: {
    label: "ROI claim tied to a budget decision",
    description: "Financial return projection is used to justify an approval request — verify source data.",
    repair: [
      "Cite source data and calculation methodology",
      "Have finance or an independent party validate the projection",
    ],
  },
  EXEC_MODEL_OUTPUT_AS_FACT: {
    label: "Calculated result presented as established fact",
    description: "Multiple numbers chained through inferential language without disclosing the model or assumptions.",
    repair: [
      'Label as modeled: "Our analysis suggests…" not "This shows…"',
      "Disclose model inputs, assumptions, and limitations",
    ],
  },
  EXEC_INTERNAL_CONTRADICTION: {
    label: "Document contradicts itself",
    description: "Two statements in the same document make opposing claims about the same subject.",
    repair: [
      "Identify which statement is accurate and remove or correct the other",
      "If both are true in different contexts, clarify the scope of each",
    ],
  },
  EXEC_EXTRACTABILITY_RISK: {
    label: "Statement easily quoted out of context",
    description: "This sentence carries strong standalone meaning and could be selectively quoted to misrepresent your position.",
    repair: [
      "Add context-dependent language or qualifiers",
      'Embed conditions: "Under [specific conditions], …" rather than making absolute statements',
    ],
  },
};

// Verdict Sentence Generator
export function generateVerdictSentence(
  reasons: ExecEvaluation["reasons"],
  verdict: "PASS" | "WARN" | "FAIL"
): string {
  const critCount = reasons.filter((r) => r.severity === "CRITICAL").length;
  const highCount = reasons.filter((r) => r.severity === "HIGH").length;
  const hasContradictions = reasons.some((r) => r.code === "EXEC_INTERNAL_CONTRADICTION");
  const hasExtractability = reasons.some((r) => r.code === "EXEC_EXTRACTABILITY_RISK");

  let sentence = "";

  if (verdict === "PASS") {
    sentence = "This document passes initial structural review with minor observations.";
  } else if (critCount === 0 && highCount > 0) {
    sentence = `This document has ${highCount} high-severity flag${highCount > 1 ? "s" : ""} that should be reviewed before distribution.`;
  } else if (critCount <= 3) {
    sentence = `This document contains ${critCount} critical flag${critCount > 1 ? "s" : ""} that warrant${critCount === 1 ? "s" : ""} review before filing.`;
  } else {
    sentence = `This document has ${critCount} critical flags that would likely draw regulatory scrutiny if reviewed.`;
  }

  const addons: string[] = [];
  if (hasContradictions) addons.push("Internal contradictions were detected.");
  if (hasExtractability) addons.push("Multiple sentences are highly quotable out of context.");

  return addons.length > 0 ? `${sentence} ${addons.join(" ")}` : sentence;
}
