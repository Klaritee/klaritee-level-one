// engine/lexicons/exec.v0.ts
// Executive lens lexicon v0.3
// Deterministic pattern arrays for narrative integrity detection

// =============================================================================
// v0.1 CORE DETECTORS
// =============================================================================

/**
 * HYPE_WORDS
 * Superlatives and extreme qualifiers lacking evidence
 */
export const HYPE_WORDS = [
  "unprecedented",
  "revolutionary",
  "groundbreaking",
  "game-changing",
  "game changer",
  "world-class",
  "best-in-class",
  "industry-leading",
  "cutting-edge",
  "next-generation",
  "disruptive",
  "transformative",
  "unparalleled",
  "unmatched",
  "unrivaled",
  "legendary",
  "iconic",
  "breakthrough",
  "paradigm shift",
  "sea change",
  "inflection point",
  "moonshot",
  "exponential",
  "explosive growth",
  "skyrocketing",
  "soaring",
] as const;

/**
 * SWEEPING_QUANTIFIERS
 * Absolute claims that are rarely literally true
 */
export const SWEEPING_QUANTIFIERS = [
  "everyone knows",
  "nobody can",
  "always",
  "never",
  "all of",
  "none of",
  "every single",
  "without exception",
  "the entire industry",
  "the whole market",
  "100%",
  "zero risk",
  "no downside",
  "completely",
  "totally",
  "absolutely",
  "entirely",
  "universally",
] as const;

/**
 * CAUSAL_TRIGGERS
 * Language implying causation that may lack evidence
 */
export const CAUSAL_TRIGGERS = [
  "this proves",
  "this shows",
  "this demonstrates",
  "clearly indicates",
  "as a result",
  "because of this",
  "due to our",
  "thanks to our",
  "driven by",
  "caused by",
  "leads to",
  "resulted in",
  "therefore",
  "consequently",
  "which is why",
  "this means",
  "the reason is",
  "it follows that",
] as const;

/**
 * MECHANISM_WORDS
 * Signals that a causal mechanism is explained (discount)
 */
export const MECHANISM_WORDS = [
  "by reducing",
  "by increasing",
  "through our",
  "via the",
  "the mechanism",
  "how it works",
  "the process",
  "step by step",
  "specifically",
  "in detail",
  "technically",
  "the way this works",
] as const;

/**
 * DOMINANCE_WORDS
 * Forward-looking competitive claims
 */
export const DOMINANCE_WORDS = [
  "will dominate",
  "will disrupt",
  "will revolutionize",
  "will transform",
  "will replace",
  "will eliminate",
  "will crush",
  "will destroy",
  "will overtake",
  "will surpass",
  "will outpace",
  "will leave behind",
  "market leader",
  "category killer",
  "first mover",
  "dominant position",
  "competitive moat",
  "winner take all",
  "winner-take-all",
] as const;

/**
 * FUTURE_CERTAINTY_WORDS
 * Expressing certainty about uncertain future
 */
export const FUTURE_CERTAINTY_WORDS = [
  "will definitely",
  "will certainly",
  "will undoubtedly",
  "is guaranteed to",
  "is certain to",
  "is destined to",
  "is poised to",
  "is set to",
  "is going to",
  "will inevitably",
  "inevitably",
  "without a doubt",
  "there's no question",
  "mark my words",
  "i guarantee",
  "we guarantee",
  "certain to",
  "bound to",
  "sure to",
] as const;

/**
 * HEDGE_WORDS
 * Appropriate uncertainty language (discount)
 */
export const HEDGE_WORDS = [
  "we believe",
  "we expect",
  "we anticipate",
  "we estimate",
  "we project",
  "in our view",
  "in our opinion",
  "potentially",
  "possibly",
  "likely",
  "unlikely",
  "may",
  "might",
  "could",
  "should",
  "appears to",
  "seems to",
  "suggests",
  "indicates",
  "approximately",
  "roughly",
  "around",
  "about",
  "estimated",
  "projected",
  "forecasted",
] as const;

/**
 * TIME_ANCHORS
 * Aggressive timeline claims
 */
export const TIME_ANCHORS = [
  "by next quarter",
  "by end of year",
  "by year end",
  "within months",
  "within weeks",
  "in the coming weeks",
  "in the coming months",
  "very soon",
  "imminently",
  "any day now",
  "right around the corner",
  "on the horizon",
  "just ahead",
] as const;

/**
 * IMPLICIT_QUANTIFIERS
 * Vague quantity claims lacking baseline
 */
export const IMPLICIT_QUANTIFIERS = [
  "significant growth",
  "significant increase",
  "significant improvement",
  "substantial growth",
  "substantial increase",
  "substantial improvement",
  "major growth",
  "major increase",
  "major improvement",
  "strong growth",
  "strong performance",
  "robust growth",
  "rapid growth",
  "rapid expansion",
  "considerable",
  "meaningful",
  "notable",
  "remarkable",
  "impressive",
  "dramatic",
  "massive",
  "huge",
  "enormous",
] as const;

/**
 * NON_EVIDENCE_NUMBER_PATTERNS
 * Numeric patterns that don't constitute evidence (scrub before checking)
 */
export const NON_EVIDENCE_NUMBER_PATTERNS = [
  /\b(q[1-4]|fy)\s*['"]?\d{2,4}/gi,
  /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}/gi,
  /\b\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/g,
  /\b(19|20)\d{2}\b/g,
  /\bversion\s*\d+/gi,
  /\bv\d+(\.\d+)*/gi,
  /\b\d{1,2}\s*(am|pm)\b/gi,
  /\$\d+(\.\d{2})?\s*(per|\/)\s*(month|year|user|seat)/gi,
  /\b(iphone|galaxy|pixel|model)\s*\d+/gi,
  /\bgpt-?\d+(\.\d+)?/gi,
  /\bclaude\s*\d+(\.\d+)?/gi,
  /\b(version|release|update)\s*\d+/gi,
] as const;

/**
 * NUMERIC_EVIDENCE_PATTERNS
 * Patterns suggesting real quantitative evidence
 */
export const NUMERIC_EVIDENCE_PATTERNS = [
  /\d+(\.\d+)?%/,
  /\$\d+(\.\d+)?\s*(million|billion|m|b|k)\b/i,
  /\d+(\.\d+)?\s*(million|billion|m|b|k)\s*(users|customers|revenue|arr|mrr)/i,
  /\d+x\s+(increase|growth|improvement|faster|better)/i,
  /grew\s+\d+(\.\d+)?%/i,
  /increased\s+(by\s+)?\d+(\.\d+)?%/i,
  /decreased\s+(by\s+)?\d+(\.\d+)?%/i,
  /\d+(\.\d+)?\s*basis\s*points/i,
  /from\s+\$?\d+.*to\s+\$?\d+/i,
  /\d+\s*out\s*of\s*\d+/i,
] as const;

// =============================================================================
// v0.2 DETECTORS - HYPE PATTERN DETECTION
// =============================================================================

/**
 * HISTORICAL SHOCK ANCHORS
 * Crisis/paradigm comparisons used for urgency
 */
export const HISTORICAL_SHOCK_ANCHORS = [
  "like covid",
  "like the pandemic",
  "like 2008",
  "like the financial crisis",
  "like the great depression",
  "like 9/11",
  "like the internet",
  "like the industrial revolution",
  "once in a generation",
  "once in a lifetime",
  "once in a century",
  "tipping point",
  "paradigm shift",
  "inflection point",
  "turning point",
  "point of no return",
  "before and after moment",
  "everything changed",
  "the world changed",
  "nothing will ever be the same",
  "history will remember",
  "we'll look back",
  "our children will ask",
  "future generations",
  "think back to",
  "remember when",
] as const;

/**
 * ANECDOTAL ANCHORS
 * Personal stories substituted for evidence
 */
export const ANECDOTAL_ANCHORS = [
  "a friend of mine",
  "friend of mine",
  "someone i know",
  "i know someone who",
  "i was talking to",
  "i spoke with",
  "i heard from",
  "i was shocked",
  "i couldn't believe",
  "in my experience",
  "from what i've seen",
  "from what i've heard",
  "people are saying",
  "everyone i talk to",
  "everyone is saying",
  "word on the street",
  "i've been told",
  "sources say",
  "insiders say",
  "those in the know",
  "people in the industry",
] as const;

/**
 * SLOPE EXTRAPOLATION TRIGGERS
 * Inevitability framing without friction acknowledgment
 */
export const SLOPE_EXTRAPOLATION_TRIGGERS = [
  "inevitable",
  "inevitably",
  "unstoppable",
  "can't be stopped",
  "cannot be stopped",
  "no stopping",
  "only a matter of time",
  "just a matter of time",
  "when not if",
  "not if but when",
  "the future is clear",
  "the writing is on the wall",
  "the trajectory is clear",
  "on track to",
  "heading toward",
  "you're next",
  "coming for",
  "your job is next",
  "your industry is next",
  "next generation will",
  "within our lifetime",
  "sooner than you think",
  "faster than expected",
  "faster than anyone expected",
  "accelerating",
  "the pace is accelerating",
  "exponentially",
  "hockey stick",
  "escape velocity",
  "this is just the beginning",
  "we're just getting started",
  "we're only at the beginning",
  "tip of the iceberg",
] as const;

/**
 * SECTOR LIST WORDS
 * Industry/profession terms for sector sweep detection
 */
export const SECTOR_LIST_WORDS = [
  "lawyers",
  "doctors",
  "accountants",
  "consultants",
  "engineers",
  "developers",
  "programmers",
  "analysts",
  "bankers",
  "traders",
  "advisors",
  "managers",
  "executives",
  "administrators",
  "teachers",
  "professors",
  "journalists",
  "writers",
  "designers",
  "marketers",
  "salespeople",
  "recruiters",
  "hr",
  "finance",
  "legal",
  "medical",
  "healthcare",
  "education",
  "law firms",
  "accounting firms",
  "consulting firms",
  "hospitals",
  "banks",
  "insurance",
  "real estate",
  "pharma",
  "pharmaceutical",
  "manufacturing",
  "retail",
  "logistics",
  "customer service",
  "white collar",
  "white-collar",
  "knowledge workers",
  "knowledge work",
  "office workers",
  "professional services",
] as const;

/**
 * DISPLACEMENT VERBS
 * Actions implying job/industry elimination
 */
export const DISPLACEMENT_VERBS = [
  "replace",
  "replaced",
  "replacing",
  "eliminate",
  "eliminated",
  "eliminating",
  "disrupt",
  "disrupted",
  "disrupting",
  "automate",
  "automated",
  "automating",
  "obsolete",
  "make obsolete",
  "render obsolete",
  "displace",
  "displaced",
  "displacing",
  "wipe out",
  "wiped out",
  "wiping out",
  "take over",
  "taking over",
  "taken over",
  "eat into",
  "eating into",
  "cannibalize",
  "transform",
  "transformed",
  "transforming",
  "reshape",
  "reshaped",
  "reshaping",
  "upend",
  "upended",
  "upending",
] as const;

// =============================================================================
// v0.3 DETECTORS - AUTHORITY & FRAMING PATTERNS
// =============================================================================

/**
 * INSIDER AUTHORITY SUBSTITUTION
 * Using proximity/experience as substitute for evidence
 */
export const INSIDER_AUTHORITY_ANCHORS = [
  "i work in",
  "i've spent",
  "i've been in",
  "i live in this world",
  "i've seen firsthand",
  "in my experience",
  "as someone who works in",
  "as someone in the industry",
  "the people building this",
  "the people who would know",
  "those of us in",
  "those of us who work in",
  "insiders know",
  "people in the industry",
  "people in the space",
  "people close to this",
  "sources tell me",
  "i can tell you",
  "trust me",
  "believe me",
  "take it from me",
  "i've been doing this for",
  "after years of",
  "after decades of",
  "from my vantage point",
  "from where i sit",
  "in this world",
  "in this industry",
  "in this space",
  "those who know",
  "if you knew what i know",
  "what i've seen",
] as const;

/**
 * TIMELINE ASSERTION PATTERNS
 * Specific timeframes asserted without methodology
 */
export const TIMELINE_ASSERTION_PATTERNS = [
  "within a year",
  "within two years",
  "within three years",
  "within five years",
  "within ten years",
  "in a year",
  "in two years",
  "in three years",
  "in five years",
  "in ten years",
  "by the end of this year",
  "by the end of next year",
  "by 2025",
  "by 2026",
  "by 2027",
  "by 2028",
  "by 2029",
  "by 2030",
  "by 2035",
  "by 2040",
  "one to five years",
  "one to three years",
  "two to five years",
  "three to five years",
  "five to ten years",
  "in the next year",
  "in the next few years",
  "in the next decade",
  "within months",
  "within weeks",
  "this year",
  "next year",
  "before long",
  "any day now",
  "in our lifetime",
  "within our lifetimes",
  "in a few short years",
  "in the near future",
  "in the not too distant future",
  "not in ten years",
  "not someday",
] as const;

/**
 * TIMELINE HEDGES (discount if present)
 * Signals that timeline is qualified
 */
export const TIMELINE_HEDGES = [
  "if current trends",
  "if this continues",
  "assuming",
  "could be",
  "might be",
  "potentially",
  "possibly",
  "estimates suggest",
  "projections indicate",
  "forecasts suggest",
  "according to projections",
  "based on current trajectory",
  "depending on",
  "uncertain",
  "unclear",
  "hard to predict",
  "difficult to say",
  "impossible to know",
  "time will tell",
  "remains to be seen",
  "we'll see",
  "it depends",
  "variable",
  "unpredictable",
] as const;

/**
 * UNFALSIFIABLE DISMISSAL PATTERNS
 * Pre-emptive rejection of counterarguments
 */
export const UNFALSIFIABLE_DISMISSAL_PATTERNS = [
  "anyone who disagrees",
  "anyone who thinks otherwise",
  "anyone still making that argument",
  "anyone who says otherwise",
  "if you don't see this",
  "if you don't believe",
  "if you haven't tried",
  "if you haven't seen",
  "you just don't understand",
  "you're not paying attention",
  "you're in denial",
  "you haven't been paying attention",
  "has an incentive to",
  "have an incentive to",
  "hasn't used",
  "hasn't seen",
  "hasn't tried",
  "haven't used",
  "haven't seen",
  "haven't tried",
  "is out of touch",
  "are out of touch",
  "is behind the times",
  "is living in the past",
  "doesn't get it",
  "don't get it",
  "don't understand",
  "refuse to see",
  "refuse to accept",
  "refuse to believe",
  "refusing to see",
  "refusing to accept",
  "in denial",
  "head in the sand",
  "heads in the sand",
  "willfully ignorant",
  "willfully blind",
  "the debate is over",
  "the argument is over",
  "the discussion is over",
  "it's settled",
  "this is settled",
  "there's no question",
  "there's no debate",
  "there's no argument",
  "only a fool would",
  "only an idiot would",
  "only the naive",
  "anyone paying attention",
  "those paying attention",
  "if you're paying attention",
  "wake up",
  "open your eyes",
  "face reality",
  "face the facts",
  "the facts are clear",
  "denying reality",
] as const;

/**
 * EMOTIONAL EVIDENCE PATTERNS
 * Personal feelings presented as proof
 */
export const EMOTIONAL_EVIDENCE_PATTERNS = [
  "shocked me",
  "blew my mind",
  "blew me away",
  "shook me",
  "floored me",
  "stunned me",
  "amazed me",
  "terrified me",
  "scared me",
  "frightened me",
  "excited me",
  "thrilled me",
  "something clicked",
  "it hit me",
  "i realized",
  "i couldn't believe",
  "i was speechless",
  "i was blown away",
  "i was amazed",
  "i was stunned",
  "i was floored",
  "i was shocked",
  "jaw dropped",
  "my jaw dropped",
  "mind-blowing",
  "eye-opening",
  "game-changing",
  "life-changing",
  "world-changing",
  "chills down my spine",
  "gave me chills",
  "sent chills",
  "kept me up at night",
  "keeps me up at night",
  "i can't stop thinking about",
  "i haven't stopped thinking about",
  "haunts me",
  "haunted me",
  "changed everything for me",
  "changed my perspective",
  "opened my eyes",
  "woke me up",
  "hit different",
  "hits different",
  "gave me pause",
  "stopped me in my tracks",
  "i felt it",
  "i sensed it",
  "i knew in that moment",
  "that's when i knew",
  "that's when it hit me",
] as const;

/**
 * FALSE PRECISION PATTERNS (RegExp)
 * Specific numbers creating illusion of rigor without citation
 */
export const FALSE_PRECISION_PATTERNS = [
  /\b\d{1,2}\s*%\s*of\s*(people|workers|jobs|companies|firms|employees|roles|positions|tasks)/gi,
  /\b(99|98|97|95|90|80|75|70|60|50)\s*%/gi,
  /\bdoubling\s+(every|approximately every)\s+\d+\s+(months|weeks|days|years)/gi,
  /\b\d+x\s+(faster|better|smarter|more capable|more efficient|more productive)/gi,
  /\b\d+\s*(-|to)\s*\d+\s+times\s+(faster|better|smarter|more)/gi,
  /\bexactly\s+\d+/gi,
  /\bprecisely\s+\d+/gi,
  /\b\d+\s+million\s+(people|workers|jobs|citizens|users|employees)/gi,
  /\b\d+\s+billion/gi,
  /\bevery\s+\d+\s+(months|weeks|days|hours|minutes)/gi,
  /\b\d+\s+out\s+of\s+\d+\s+(people|workers|experts|companies)/gi,
  /\b(one|two|three|four|five)\s+out\s+of\s+(ten|five|four|three)\b/gi,
  /\b\d{1,2}\s*-\s*\d{1,2}\s*%/gi,
] as const;

/**
 * CITATION SIGNALS (discount for false precision)
 * Indicates numbers may be sourced
 */
export const CITATION_SIGNALS = [
  "according to",
  "study found",
  "study shows",
  "study suggests",
  "research found",
  "research shows",
  "research suggests",
  "data shows",
  "data suggests",
  "data indicates",
  "survey found",
  "survey shows",
  "report found",
  "report shows",
  "analysis shows",
  "analysis found",
  "published in",
  "peer-reviewed",
  "peer reviewed",
  "journal",
  "university of",
  "institute",
  "foundation",
  "[1]",
  "[2]",
  "[3]",
  "[4]",
  "[5]",
  "(source:",
  "(citation:",
  "(reference:",
  "cited in",
  "referenced in",
  "per the",
  "as reported by",
  "as noted by",
  "as documented by",
  "researchers found",
  "researchers at",
  "scientists found",
  "scientists at",
  "analysts at",
  "economists at",
] as const;

/**
 * TESTIMONIAL ANCHORS
 * Single anecdotal sources
 */
export const TESTIMONIAL_ANCHORS = [
  "a friend of mine",
  "my friend",
  "a colleague",
  "my colleague",
  "someone i know",
  "someone i spoke to",
  "someone i talked to",
  "someone told me",
  "i talked to",
  "i spoke with",
  "i met with",
  "i was talking with",
  "a partner at",
  "a manager at",
  "an executive at",
  "a senior person at",
  "a ceo told me",
  "a founder told me",
  "a vp told me",
  "a director told me",
  "people i've talked to",
  "people i know",
  "folks i've spoken with",
  "folks i know",
  "sources say",
  "one person said",
  "one person told me",
  "another person said",
  "another said",
  "they told me",
  "he told me",
  "she told me",
  "reached out to me",
  "confided in me",
  "shared with me",
  "mentioned to me",
  "let me know",
  "gave me a call",
  "sent me a message",
  "texted me",
  "emailed me",
  "dm'd me",
  "messaged me",
] as const;

/**
 * TESTIMONIAL STACK SIGNALS
 * Indicates multiple stacked anecdotes (amplifier)
 */
export const TESTIMONIAL_STACK_SIGNALS = [
  "and another",
  "another one",
  "multiple people",
  "several people",
  "many people",
  "a number of people",
  "numerous people",
  "everyone i talk to",
  "everyone i know",
  "everyone i've spoken to",
  "everyone i've talked to",
  "all the people",
  "all of them",
  "person after person",
  "time and again",
  "time after time",
  "over and over",
  "again and again",
  "i keep hearing",
  "i hear this constantly",
  "i hear this all the time",
  "i hear it everywhere",
  "across the board",
  "without exception",
  "every single one",
  "every one of them",
  "consistently",
  "universally",
  "the pattern is clear",
  "the same story",
  "same thing",
  "told me the same",
] as const;