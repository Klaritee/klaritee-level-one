// app/api/evaluate/evaluateExecutive.ts
// ============================================================
// QUARANTINED — Chunk 4 Boundary Truth
//
// This file is NO LONGER an active authority in the calibrated
// evaluation path. The main route (route.ts) uses the calibrated
// pipeline → boundary projector → persistence adapter flow.
//
// Retained for backward compatibility only. Do not import in
// the calibrated route path.
// ============================================================
//
// Klaritee Verify – v0.5.0 Executive Evaluation Engine (LEGACY)
// 33 Detectors: 28 Original + 4 Decision + 1 Contradiction
// + Extraction Layer (Named Claims, Decision Points, Internal Evidence, Methodology Gaps)
// + Decision Support Map Linker

import { createHash, randomUUID } from "crypto";

// ============================================
// IMPORTS - NEW EXTRACTION & LINKING LAYER
// ============================================
import { segmentDocument } from "@/engine/utils/segmenter";
import { extractNamedClaims, type NamedClaim } from "@/engine/extractors/namedClaims";
import { extractDecisionPoints, type DecisionPoint } from "@/engine/extractors/decisionPoints";
import { extractInternalEvidence, type InternalEvidenceClaim } from "@/engine/extractors/internalEvidence";
import { extractMethodologyGaps, type MethodologyGap } from "@/engine/extractors/methodologyGaps";
import { buildDecisionSupportMap, type DecisionSupportLink } from "@/engine/linkers/decisionSupportMap";
import { detectContradictions, type Contradiction } from "@/engine/detectors/contradictions";
         import { detectExtractability, type ExtractabilityResult } from "@/engine/detectors/extractability";
import { buildDocumentMap } from "@/app/lib/evaluationState";
import { findPhraseAnchors, findRegexAnchors } from "@/engine/utils/anchor";

// ============================================
// CONSTANTS
// ============================================
const ENGINE_VERSION = "0.7.0";

function nowUtcIso(): string {
  return new Date().toISOString();
}

function hashText(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

// ============================================
// LEXICONS - ORIGINAL 13 DETECTORS
// ============================================
const CAUSAL_PATTERNS = [
  /\b(because of|due to|as a result of|caused by|led to|resulting in|thanks to|driven by|owing to)\b/gi,
  /\b(this (means|shows|proves|demonstrates|indicates|suggests))\b/gi,
  /\b(therefore|thus|hence|consequently|accordingly)\b/gi,
];

const FORWARD_DOMINANCE_PHRASES = [
  "will dominate",
  "will disrupt",
  "will transform",
  "will revolutionize",
  "will replace",
  "will eliminate",
  "will change everything",
  "will be the future",
  "is the future",
  "will take over",
  "will become the standard",
  "will reshape",
  "inevitable",
  "unstoppable",
  "no one can stop",
  "destined to",
  "will own the market",
  "will capture",
  "will lead the",
];

const SUPERLATIVE_PHRASES = [
  "the best",
  "the worst",
  "the most",
  "the least",
  "the only",
  "the first",
  "the greatest",
  "the fastest",
  "the biggest",
  "the largest",
  "unprecedented",
  "unparalleled",
  "unmatched",
  "revolutionary",
  "groundbreaking",
  "game-changing",
  "industry-leading",
  "world-class",
  "best-in-class",
  "state-of-the-art",
  "cutting-edge",
  "next-generation",
  "bleeding edge",
  "paradigm shift",
  "disruptive",
  "exponential",
  "massive",
  "huge",
  "enormous",
  "incredible",
  "amazing",
  "remarkable",
];

const HISTORICAL_SHOCK_PHRASES = [
  "covid",
  "pandemic",
  "2008",
  "financial crisis",
  "great depression",
  "dot-com",
  "bubble",
  "black swan",
  "once in a generation",
  "once in a lifetime",
  "never seen before",
  "like nothing we've seen",
  "unprecedented times",
  "historic moment",
  "turning point",
  "inflection point",
  "seismic shift",
  "wake-up call",
  "reckoning",
  "day of reckoning",
];

const ANECDOTAL_PHRASES = [
  "a friend of mine",
  "someone i know",
  "i know someone who",
  "my friend",
  "my colleague",
  "a colleague of mine",
  "i heard",
  "i was told",
  "someone told me",
  "a client of mine",
  "one of my clients",
  "a customer",
  "a guy i know",
  "this person i met",
  "i met someone",
  "personal experience",
  "in my experience",
  "from what i've seen",
  "i've seen cases",
  "i've heard stories",
  "the other day",
];

const SLOPE_PHRASES = [
  "exponentially",
  "hockey stick",
  "j-curve",
  "inflection point",
  "accelerating",
  "compounding",
  "doubling",
  "tripling",
  "10x",
  "100x",
  "will only get",
  "just the beginning",
  "tip of the iceberg",
  "early innings",
  "early days",
  "scratching the surface",
  "extrapolate",
  "trajectory",
  "on track to",
  "pace of",
  "rate of change",
  "rate of growth",
  "rate of improvement",
];

const SECTOR_SWEEP_PHRASES = [
  "every industry",
  "all industries",
  "all sectors",
  "every sector",
  "across industries",
  "across sectors",
  "across the board",
  "no industry",
  "no sector",
  "no profession",
  "no job",
  "lawyers and doctors",
  "doctors and lawyers",
  "accountants and lawyers",
  "white-collar",
  "knowledge workers",
  "professional services",
  "every profession",
  "all professions",
  "every job",
  "all jobs",
  "every role",
  "every function",
  "every department",
];

const INSIDER_AUTHORITY_PHRASES = [
  "i've spent",
  "i've been in",
  "i've worked in",
  "having worked in",
  "in my years",
  "in my experience",
  "from my experience",
  "as someone who",
  "as someone in",
  "speaking as",
  "i can tell you",
  "trust me",
  "believe me",
  "i know this space",
  "i know this industry",
  "i live this",
  "i've seen firsthand",
  "i've witnessed",
  "on the inside",
  "behind the scenes",
  "from the inside",
  "from where i sit",
];

const TIMELINE_PREDICTION_PHRASES = [
  "within a year",
  "within two years",
  "within five years",
  "within ten years",
  "in the next year",
  "in the next few years",
  "in the coming years",
  "by 2024",
  "by 2025",
  "by 2026",
  "by 2027",
  "by 2028",
  "by 2029",
  "by 2030",
  "by end of year",
  "by the end of",
  "by next year",
  "not in ten years",
  "one to five years",
  "five to ten years",
  "sooner than you think",
  "faster than expected",
  "quicker than",
];

const UNFALSIFIABLE_DISMISSAL_PHRASES = [
  "anyone who disagrees",
  "anyone who thinks otherwise",
  "anyone who says otherwise",
  "anyone still making",
  "anyone still arguing",
  "anyone who denies",
  "if you don't see",
  "if you can't see",
  "if you refuse to see",
  "the debate is over",
  "it's settled",
  "this is settled",
  "only a fool",
  "only an idiot",
  "you'd have to be",
  "hasn't been paying attention",
  "not paying attention",
  "either hasn't used",
  "hasn't tried",
  "hasn't experienced",
];

const EMOTIONAL_EVIDENCE_PHRASES = [
  "something clicked",
  "it hit me",
  "it struck me",
  "i realized",
  "i was blown away",
  "blew my mind",
  "mind-blowing",
  "jaw-dropping",
  "i couldn't believe",
  "shocked me",
  "floored me",
  "stunned me",
  "gave me chills",
  "goosebumps",
  "brought tears",
  "moved me",
  "i felt it",
  "you can feel",
  "visceral",
  "gut feeling",
  "my heart",
  "in my bones",
  "deep down",
  "instinctively",
];

const FALSE_PRECISION_PHRASES = [
  /\b\d{1,3}(\.\d+)?%\s+(of|increase|decrease|growth|decline|improvement)/gi,
  /\b(exactly|precisely)\s+\d+/gi,
  /\b\d+(\.\d+)?\s*(times|x)\s+(more|less|better|worse|faster|slower)/gi,
];

const TESTIMONIAL_STACK_PHRASES = [
  "my family",
  "my friends",
  "my colleagues",
  "my team",
  "everyone i know",
  "everyone i talk to",
  "everyone around me",
  "people i respect",
  "people i trust",
  "smart people",
  "the people i care about",
  "loved ones",
  "my network",
  "my circle",
  "my peers",
  "fellow",
  "other founders",
];

// ============================================
// LEXICONS - CREDIBILITY MANIPULATION (10 NEW)
// ============================================
const UNNAMED_EXPERT_PHRASES = [
  "experts say",
  "experts agree",
  "experts believe",
  "experts warn",
  "experts predict",
  "according to experts",
  "leading experts",
  "top experts",
  "studies show",
  "studies suggest",
  "studies indicate",
  "studies have shown",
  "studies have found",
  "research shows",
  "research suggests",
  "research indicates",
  "research has shown",
  "research has found",
  "scientists say",
  "scientists believe",
  "scientists warn",
  "scientists agree",
  "researchers say",
  "researchers found",
  "researchers believe",
  "analysts say",
  "analysts believe",
  "analysts predict",
  "economists say",
  "economists believe",
  "economists predict",
  "doctors say",
  "doctors recommend",
  "doctors agree",
  "psychologists say",
  "data shows",
  "data suggests",
  "data indicates",
  "evidence shows",
  "evidence suggests",
  "the science says",
  "the science is clear",
  "the data is clear",
  "the research is clear",
];

const CONSENSUS_PHRASES = [
  "everyone knows",
  "everyone agrees",
  "everyone understands",
  "everybody knows",
  "we all know",
  "as we all know",
  "it's widely accepted",
  "it's widely known",
  "it's widely understood",
  "it's well known",
  "it's well established",
  "it's common knowledge",
  "it's generally accepted",
  "it's universally accepted",
  "it's universally acknowledged",
  "no one disputes",
  "no one denies",
  "no one questions",
  "no serious person",
  "no reasonable person",
  "no credible person",
  "any reasonable person",
  "any thinking person",
  "any intelligent person",
  "the consensus is",
  "the consensus view",
  "scientific consensus",
  "broad consensus",
  "overwhelming consensus",
  "there's no debate",
  "the science is settled",
  "it's settled science",
  "this is not controversial",
  "this is not disputed",
  "beyond dispute",
  "beyond question",
  "unquestionably",
  "undeniably",
  "indisputably",
  "obviously true",
  "self-evident",
  "goes without saying",
  "needless to say",
  "of course",
];

const VAGUE_ATTRIBUTION_PHRASES = [
  "some say",
  "some believe",
  "some argue",
  "some people say",
  "some people think",
  "some people believe",
  "many say",
  "many believe",
  "many argue",
  "many people",
  "many experts",
  "many scientists",
  "people are saying",
  "people say",
  "people believe",
  "people think",
  "i've heard",
  "i've been told",
  "i've been hearing",
  "word is",
  "rumor has it",
  "they say",
  "they're saying",
  "it's been said",
  "it's said that",
  "it's rumored",
  "sources say",
  "sources indicate",
  "sources suggest",
  "insiders say",
  "insiders report",
  "industry insiders",
  "those in the know",
  "those who know",
  "people who know",
  "people familiar with",
  "according to sources",
  "according to insiders",
  "according to reports",
  "reports say",
  "reports suggest",
  "reports indicate",
  "there are reports",
  "allegedly",
  "reportedly",
  "apparently",
  "supposedly",
  "seemingly",
  "ostensibly",
];

const INSTITUTIONAL_PROXY_PHRASES = [
  "harvard study",
  "stanford study",
  "mit study",
  "yale study",
  "princeton study",
  "oxford study",
  "cambridge study",
  "berkeley study",
  "harvard researchers",
  "stanford researchers",
  "mit researchers",
  "yale researchers",
  "harvard scientists",
  "stanford scientists",
  "mit scientists",
  "harvard professor",
  "stanford professor",
  "mit professor",
  "ivy league",
  "top university",
  "top universities",
  "leading university",
  "leading universities",
  "prestigious university",
  "prestigious institution",
  "world-renowned",
  "world-class",
  "top-tier",
  "government study",
  "government research",
  "government report",
  "federal study",
  "federal research",
  "official study",
  "official report",
  "official data",
  "peer-reviewed",
  "peer reviewed",
  "published research",
  "published study",
  "journal study",
  "medical journal",
  "scientific journal",
  "lancet study",
  "nature study",
  "science journal",
];

const HERD_AUTHORITY_PHRASES = [
  "millions of people",
  "millions agree",
  "millions believe",
  "millions have",
  "billions of people",
  "thousands of people",
  "most people",
  "most experts",
  "most scientists",
  "most doctors",
  "most economists",
  "the majority",
  "vast majority",
  "overwhelming majority",
  "nearly everyone",
  "almost everyone",
  "viral",
  "went viral",
  "going viral",
  "trending",
  "everyone is talking about",
  "everyone's talking about",
  "the whole world",
  "the entire world",
  "the whole internet",
  "bestselling",
  "best-selling",
  "best selling",
  "most popular",
  "most viewed",
  "most shared",
  "most liked",
  "highly rated",
  "top rated",
  "award-winning",
  "critically acclaimed",
  "widely praised",
  "widely shared",
  "widely read",
  "widely cited",
];

const SELECTIVE_EXPERTISE_PHRASES = [
  "as a doctor",
  "as a lawyer",
  "as an engineer",
  "as a scientist",
  "as a professor",
  "as a researcher",
  "as a ceo",
  "as a founder",
  "as an investor",
  "as a parent",
  "as a mother",
  "as a father",
  "as someone who",
  "in my professional opinion",
  "in my expert opinion",
  "speaking as a",
  "speaking as an",
  "from my experience",
  "from my expertise",
  "with my background",
  "with my training",
  "with my education",
  "having studied",
  "having worked in",
  "having spent years",
  "years of experience",
  "decades of experience",
  "my credentials",
  "my qualifications",
  "my expertise",
  "i'm qualified to",
  "i'm an expert in",
  "i know this field",
  "i know this industry",
  "i understand this",
  "trust me on this",
  "believe me when i say",
  "take it from me",
  "take my word",
];

const PHANTOM_STATISTIC_PATTERNS = [
  /\b\d{1,3}%\s+of\s+(people|americans|users|customers|businesses|companies|experts|scientists|doctors|studies)/gi,
  /\b(nine|eight|seven|six|five|four|three|two)\s+out\s+of\s+(ten|every\s+ten)/gi,
  /\b\d+\s+out\s+of\s+\d+\s+(people|americans|users|experts|doctors|scientists)/gi,
  /\bstatistically\b/gi,
  /\bstatistics\s+show/gi,
  /\bthe\s+numbers\s+show/gi,
  /\bthe\s+numbers\s+don't\s+lie/gi,
  /\bby\s+the\s+numbers/gi,
];

const APPEAL_TO_CONSEQUENCE_PHRASES = [
  "if you don't believe",
  "if you refuse to accept",
  "those who deny",
  "those who refuse",
  "deniers will",
  "skeptics will",
  "doubters will",
  "you'll regret",
  "you'll be sorry",
  "you'll be left behind",
  "history will judge",
  "history will remember",
  "on the wrong side of history",
  "wrong side of history",
  "future generations will",
  "your children will ask",
  "your grandchildren will",
  "don't be caught",
  "don't get caught",
  "don't be the one",
  "don't be that person",
  "you don't want to be",
  "wake up before",
  "before it's too late",
  "while you still can",
  "while there's still time",
  "the clock is ticking",
  "time is running out",
];

const AUTHORITY_BY_ASSOCIATION_PHRASES = [
  "backed by",
  "endorsed by",
  "supported by",
  "recommended by",
  "approved by",
  "trusted by",
  "used by",
  "preferred by",
  "chosen by",
  "as seen on",
  "as featured on",
  "as featured in",
  "featured in",
  "mentioned in",
  "covered by",
  "quoted in",
  "cited by",
  "referenced by",
  "praised by",
  "recognized by",
  "acknowledged by",
  "validated by",
  "verified by",
  "certified by",
  "in partnership with",
  "in collaboration with",
  "working with",
  "partnered with",
  "affiliated with",
  "associated with",
  "connected to",
  "advised by",
  "consulted by",
];

const DISMISSIVE_LABELING_PHRASES = [
  "conspiracy theory",
  "conspiracy theorist",
  "conspiracy theorists",
  "tinfoil hat",
  "flat earther",
  "science denier",
  "climate denier",
  "denier",
  "deniers",
  "denialism",
  "anti-science",
  "anti-intellectual",
  "uneducated",
  "uninformed",
  "misinformed",
  "disinformation",
  "misinformation",
  "fake news",
  "junk science",
  "pseudoscience",
  "pseudo-science",
  "fringe theory",
  "fringe view",
  "fringe belief",
  "crackpot",
  "quack",
  "charlatan",
  "snake oil",
  "grifter",
  "shill",
  "astroturf",
  "propaganda",
  "talking points",
  "parroting",
  "kool-aid",
  "drank the kool-aid",
  "brainwashed",
  "cult",
  "cultish",
  "fanboy",
  "zealot",
  "ideologue",
];

// ============================================
// LEXICONS - LOGICAL FALLACIES (5 NEW)
// ============================================

const FALSE_DICHOTOMY_PHRASES = [
  "either you",
  "either we",
  "either they",
  "you either",
  "we either",
  "you're either",
  "you are either",
  "it's either",
  "there are only two",
  "only two options",
  "only two choices",
  "only two paths",
  "only two ways",
  "two kinds of people",
  "two types of people",
  "two camps",
  "you can either",
  "we can either",
  "choose between",
  "pick a side",
  "no middle ground",
  "no in-between",
  "black and white",
  "with us or against us",
  "on our side or",
  "if you're not",
  "if you don't",
  "you must be",
  "must be one or the other",
  "can't have it both ways",
  "one or the other",
  "this or that",
  "all or nothing",
  "binary choice",
  "zero-sum",
  "win or lose",
  "succeed or fail",
  "adapt or die",
  "evolve or perish",
  "lead or follow",
  "disrupt or be disrupted",
  "eat or be eaten",
  "kill or be killed",
];

const SLIPPERY_SLOPE_PHRASES = [
  "will lead to",
  "will inevitably lead",
  "leads to",
  "leading to",
  "which leads to",
  "which will lead to",
  "and then",
  "and before you know it",
  "before long",
  "next thing you know",
  "soon enough",
  "it's only a matter of time",
  "once you start",
  "once we start",
  "once this happens",
  "if we allow",
  "if we let",
  "if we permit",
  "if this continues",
  "if this goes on",
  "where does it end",
  "where will it end",
  "slippery slope",
  "thin end of the wedge",
  "camel's nose",
  "foot in the door",
  "open the floodgates",
  "open the door to",
  "opens the door",
  "pave the way for",
  "set a precedent",
  "sets a dangerous precedent",
  "domino effect",
  "chain reaction",
  "snowball effect",
  "cascade",
  "spiral",
  "downward spiral",
  "race to the bottom",
  "point of no return",
  "no turning back",
  "can't put the genie back",
  "pandora's box",
  "unintended consequences",
];

const STRAW_MAN_PHRASES = [
  "so you're saying",
  "so what you're saying",
  "so you think",
  "so you believe",
  "what you're really saying",
  "what they really mean",
  "what they really want",
  "in other words",
  "that's like saying",
  "that's the same as saying",
  "basically saying",
  "essentially saying",
  "might as well say",
  "you might as well",
  "critics say",
  "critics claim",
  "critics argue",
  "critics would have you believe",
  "opponents claim",
  "opponents argue",
  "opponents say",
  "detractors say",
  "skeptics claim",
  "naysayers",
  "the argument against",
  "some would argue",
  "some claim that",
  "some suggest that",
  "those who oppose",
  "those against",
  "those who disagree",
  "the other side says",
  "the opposition claims",
  "they want you to think",
  "they want you to believe",
  "they would have you believe",
  "according to them",
  "if you listen to them",
  "if you believe them",
];

const CIRCULAR_REASONING_PHRASES = [
  "because it is",
  "because it's",
  "because that's what it is",
  "because that's how it is",
  "it's true because",
  "it's obvious because",
  "it's clear because",
  "the reason is because",
  "we know this because",
  "this proves that",
  "which proves that",
  "which shows that",
  "as i said",
  "as i mentioned",
  "as i already said",
  "as we already know",
  "as everyone knows",
  "it goes without saying",
  "by definition",
  "that's just how it is",
  "that's just the way it is",
  "that's the nature of",
  "it's self-evident",
  "speaks for itself",
  "the fact that",
  "the very fact that",
  "proves itself",
  "is its own proof",
  "obviously",
  "clearly",
  "undeniably",
  "unquestionably",
];

const MOTTE_BAILEY_INDICATORS = [
  "what i really meant",
  "what i actually meant",
  "what i'm really saying",
  "what i'm actually saying",
  "i'm not saying",
  "i'm not claiming",
  "i'm not arguing",
  "i never said",
  "i didn't say",
  "i didn't mean",
  "that's not what i said",
  "that's not what i meant",
  "you're misunderstanding",
  "you're misinterpreting",
  "you're taking it out of context",
  "out of context",
  "let me clarify",
  "to be clear",
  "to clarify",
  "to be fair",
  "to be precise",
  "technically",
  "in a sense",
  "in some ways",
  "in a way",
  "sort of",
  "kind of",
  "more or less",
  "broadly speaking",
  "generally speaking",
  "loosely speaking",
  "metaphorically",
  "figuratively",
  "not literally",
  "of course not literally",
  "obviously not",
  "i'm just saying",
  "all i'm saying",
  "all i said was",
  "i'm just asking questions",
  "just asking",
  "just wondering",
  "just pointing out",
  "just suggesting",
];

// ============================================
// LEXICONS - v0.5.0 NEW REASON CODES
// ============================================

// EXEC_MANUFACTURED_URGENCY - Group A: Deadline language
const MANUFACTURED_URGENCY_DEADLINE = [
  "no later than",
  "by the deadline",
  "deadline",
  "narrow window",
  "accelerated timeline",
  "before the opportunity closes",
  "window is closing",
  "window of opportunity",
  "time-sensitive",
  "time sensitive",
  "urgent",
  "urgently",
  "immediately",
  "without delay",
  "as soon as possible",
  "at the earliest",
];

// EXEC_MANUFACTURED_URGENCY - Group B: Cost of delay language
const MANUFACTURED_URGENCY_COST_OF_DELAY = [
  "each month of delay",
  "every day we wait",
  "every month we wait",
  "every week we wait",
  "cost of delay",
  "cost of inaction",
  "lost revenue per month",
  "opportunity cost of waiting",
  "delay costs",
  "delays will cost",
  "each day of delay",
  "the longer we wait",
  "while we wait",
  "falling behind",
  "competitors are moving",
  "competitors have already",
  "market is moving",
  "risk of falling behind",
];

// EXEC_MANUFACTURED_URGENCY - Group C: Action request
const MANUFACTURED_URGENCY_ACTION = [
  "approve",
  "authorize",
  "execute",
  "adopt",
  "retain",
  "allocate",
  "not to exceed",
  "sign off",
  "green light",
  "greenlight",
  "proceed with",
  "move forward",
  "act now",
  "act immediately",
  "begin immediately",
  "commence",
];

// EXEC_SCORING_WITHOUT_METHODOLOGY - Scoring signals
const SCORING_LANGUAGE = [
  "score",
  "scored",
  "scoring",
  "weighted",
  "criteria",
  "ranked",
  "ranking",
  "rating",
  "rated",
  "out of 5",
  "out of 10",
  "out of 100",
  "evaluation matrix",
  "scorecard",
];

// Numeric score patterns
const SCORING_NUMERIC_PATTERNS = [
  /\b\d+(?:\.\d+)?\s*(?:\/|out\s+of)\s*(?:5|10|100)\b/gi,
  /\b(?:score|rating|grade)\s*(?::|of|=)\s*\d+(?:\.\d+)?/gi,
];

// EXEC_SCORING_WITHOUT_METHODOLOGY - Methodology disclosure signals
const METHODOLOGY_SIGNALS = [
  "methodology",
  "weights",
  "rubric",
  "sample size",
  "evaluators",
  "n=",
  "n =",
  "based on criteria defined",
  "criteria defined as",
  "scoring method",
  "evaluation framework",
  "assessment framework",
];

// EXEC_ROI_DECISION_DRIVER - Financial return language
const ROI_LANGUAGE = [
  "roi",
  "return on investment",
  "payback period",
  "efficiency gains",
  "net benefit",
  "expected value",
  "cost savings",
  "cost reduction",
  "cost avoidance",
  "total cost of ownership",
  "break-even",
  "breakeven",
  "net present value",
  "npv",
  "internal rate of return",
  "irr",
  "total savings",
  "projected savings",
  "annual savings",
  "net savings",
];

// EXEC_ROI_DECISION_DRIVER - Approval context
const ROI_APPROVAL_CONTEXT = [
  "budget",
  "budget cap",
  "not to exceed",
  "authorize",
  "approve",
  "approval",
  "allocate",
  "allocation",
  "invest",
  "investment",
  "expenditure",
  "spend",
  "funding",
  "license fee",
  "subscription",
  "contract value",
  "total contract",
  "annual cost",
];

// EXEC_MODEL_OUTPUT_AS_FACT - Inferential language
const MODEL_INFERENTIAL_LANGUAGE = [
  "therefore",
  "resulting in",
  "yielding",
  "represents",
  "expected value",
  "which produces",
  "which yields",
  "which gives",
  "this means",
  "this translates to",
  "this equates to",
  "net of",
  "after accounting for",
  "assuming",
  "based on these figures",
  "based on this analysis",
  "the calculation shows",
  "the model shows",
  "the analysis shows",
  "projected to",
];

// ============================================
// HELPER FUNCTIONS
// ============================================
function findPhraseMatches(text: string, phrases: string[], contextChars = 80): string[] {
  const lowerText = text.toLowerCase();
  const matches: string[] = [];

  for (const phrase of phrases) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      const start = Math.max(0, pos - contextChars);
      const end = Math.min(text.length, pos + phrase.length + contextChars);
      matches.push(text.slice(start, end));
      pos += phrase.length;
    }
  }

  return matches;
}

function findRegexMatches(text: string, patterns: RegExp[], contextChars = 80): string[] {
  const matches: string[] = [];

  for (const pattern of patterns) {
    const regex = new RegExp(pattern.source, pattern.flags);
    let match;
    while ((match = regex.exec(text)) !== null) {
      const start = Math.max(0, match.index - contextChars);
      const end = Math.min(text.length, match.index + match[0].length + contextChars);
      matches.push(text.slice(start, end));
    }
  }

  return matches;
}

function countPhrases(text: string, phrases: string[]): number {
  const lowerText = text.toLowerCase();
  let count = 0;
  for (const phrase of phrases) {
    const escaped = phrase.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    const matches = lowerText.match(regex);
    if (matches) count += matches.length;
  }
  return count;
}

function hasNearbyCitation(text: string, matchIndex: number, range = 200): boolean {
  const citationSignals = [
    /\(\d{4}\)/,
    /\[\d+\]/,
    /et\s+al\./i,
    /doi:/i,
    /https?:\/\//,
    /according to [A-Z][a-z]+ [A-Z][a-z]+/,
    /Dr\.\s+[A-Z]/,
    /Prof\.\s+[A-Z]/,
    /Professor\s+[A-Z]/,
  ];

  const start = Math.max(0, matchIndex - range);
  const end = Math.min(text.length, matchIndex + range);
  const context = text.slice(start, end);

  return citationSignals.some((signal) => signal.test(context));
}

/**
 * Check if a text section has a financial decision context
 * Used by SCORING_WITHOUT_METHODOLOGY and MODEL_OUTPUT_AS_FACT for severity escalation
 */
function hasFinancialDecisionContext(text: string): boolean {
  return /\$[\d,]+|budget|vendor|contract|license|procurement|rfp|proposal|bid/i.test(text);
}

/**
 * Count numeric values in a sentence
 */
function countNumericValues(sentence: string): number {
  const patterns = [
    /\$[\d,]+(?:\.\d{1,2})?(?:\s*(?:million|billion|M|B|K|k))?/gi,
    /\d+(?:\.\d+)?%/g,
    /\b\d{2,}(?:\.\d+)?\b/g,
  ];
  let count = 0;
  for (const pattern of patterns) {
    const regex = new RegExp(pattern.source, pattern.flags);
    const matches = sentence.match(regex);
    if (matches) count += matches.length;
  }
  return count;
}

/**
 * Check if sentence has nearby citation or appendix reference
 */
function hasNearbyCitationOrAppendix(text: string, matchIndex: number, range = 200): boolean {
  if (hasNearbyCitation(text, matchIndex, range)) return true;

  const start = Math.max(0, matchIndex - range);
  const end = Math.min(text.length, matchIndex + range);
  const context = text.slice(start, end).toLowerCase();

  return /appendix|exhibit|attachment|see table|see figure|footnote/.test(context);
}

// ============================================
// DETECTOR FUNCTIONS - ORIGINAL 13
// ============================================
function detectCausalAssertion(text: string) {
  const legacyMatches = findRegexMatches(text, CAUSAL_PATTERNS, 80);
  const count = legacyMatches.length;
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasData = /\d+%|\$\d|million|billion|study|research|data|survey/i.test(text);
  let severity = hasData ? 0.1 : 0.4;
  if (count >= 5) severity = hasData ? 0.15 : 0.55;
  if (count >= 10) severity = hasData ? 0.2 : 0.7;

  const anchors = findRegexAnchors(text, CAUSAL_PATTERNS, 3);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: hasData
      ? "Causal claim present with some mechanism explanation."
      : "Causal assertions without clear evidence or mechanism.",
  };
}

function detectForwardDominance(text: string) {
  const matches = findPhraseMatches(text, FORWARD_DOMINANCE_PHRASES, 80);
  const count = countPhrases(text, FORWARD_DOMINANCE_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasHedge = /may|might|could|potentially|possibly|likely|if|assuming/i.test(text);
  let severity = hasHedge ? 0.15 : 0.5;
  if (count >= 3) severity = hasHedge ? 0.25 : 0.65;
  if (count >= 5) severity = hasHedge ? 0.35 : 0.8;

  const anchors = findPhraseAnchors(text, FORWARD_DOMINANCE_PHRASES).slice(0, 3);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: hasHedge
      ? "Forward-looking claims present but appropriately hedged."
      : "Strong forward-looking claims without qualification.",
  };
}

function detectSuperlative(text: string) {
  const count = countPhrases(text, SUPERLATIVE_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasEvidence = /\d+%|compared to|versus|vs\.|benchmark|measured|ranked/i.test(text);
  let severity = hasEvidence ? 0.2 : 0.5;
  if (count >= 5) severity = hasEvidence ? 0.35 : 0.65;
  if (count >= 10) severity = hasEvidence ? 0.5 : 0.85;

  const anchors = findPhraseAnchors(text, SUPERLATIVE_PHRASES).slice(0, 3);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: hasEvidence
      ? "Superlative language present but supported by numeric evidence."
      : "Heavy use of superlatives without comparative evidence.",
  };
}

function detectHistoricalShock(text: string) {
  const matches = findPhraseMatches(text, HISTORICAL_SHOCK_PHRASES, 100);
  const count = countPhrases(text, HISTORICAL_SHOCK_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasCertainty = /will|definitely|certainly|undoubtedly|inevitab/i.test(text);
  let severity = 0.5;
  if (count >= 2) severity = 0.65;
  if (count >= 3) severity = 0.8;
  if (hasCertainty && count >= 2) severity = Math.min(1, severity + 0.15);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 3),
    why: hasCertainty
      ? "Crisis comparison combined with certainty about future creates emotional manipulation pattern."
      : "Historical crisis comparison used for emotional anchoring.",
  };
}

function detectAnecdotal(text: string) {
  const matches = findPhraseMatches(text, ANECDOTAL_PHRASES, 100);
  const count = countPhrases(text, ANECDOTAL_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.35;
  if (count >= 3) severity = 0.55;
  if (count >= 5) severity = 0.75;
  if (count >= 8) severity = 0.9;

  const anchors = findPhraseAnchors(text, ANECDOTAL_PHRASES).slice(0, 3);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: count >= 5
      ? "Heavy reliance on personal anecdotes instead of systematic evidence."
      : "Personal anecdote presented as evidence for causal claim.",
  };
}

function detectSlopeAssertion(text: string) {
  const matches = findPhraseMatches(text, SLOPE_PHRASES, 80);
  const count = countPhrases(text, SLOPE_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasConditional = /if|assuming|could|may|potentially|depends/i.test(text);
  let severity = hasConditional ? 0.35 : 0.6;
  if (count >= 3) severity = hasConditional ? 0.5 : 0.75;
  if (count >= 5) severity = hasConditional ? 0.65 : 0.9;

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 3),
    why: hasConditional
      ? "Extrapolation present but includes conditional or uncertainty language."
      : "Strong extrapolation claims without acknowledging potential friction or limits.",
  };
}

function detectSectorSweep(text: string) {
  const matches = findPhraseMatches(text, SECTOR_SWEEP_PHRASES, 100);
  const count = countPhrases(text, SECTOR_SWEEP_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasTimelineToo = TIMELINE_PREDICTION_PHRASES.some((p) =>
    text.toLowerCase().includes(p.toLowerCase())
  );
  let severity = 0.55;
  if (count >= 2) severity = 0.7;
  if (count >= 3) severity = 0.85;
  if (hasTimelineToo) severity = Math.min(1, severity + 0.15);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 3),
    why: hasTimelineToo
      ? "Multiple regulated professions compressed into single displacement wave with timeline."
      : "Broad generalization across multiple sectors without domain-specific analysis.",
  };
}

function detectInsiderAuthority(text: string) {
  const matches = findPhraseMatches(text, INSIDER_AUTHORITY_PHRASES, 100);
  const count = countPhrases(text, INSIDER_AUTHORITY_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasExternalData = /study|research|data|survey|report|according to|published/i.test(text);
  let severity = hasExternalData ? 0.25 : 0.55;
  if (count >= 3) severity = hasExternalData ? 0.4 : 0.7;
  if (count >= 5) severity = hasExternalData ? 0.5 : 0.85;

  const anchors = findPhraseAnchors(text, INSIDER_AUTHORITY_PHRASES).slice(0, 3);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: hasExternalData
      ? "Insider perspective present but supported by external data."
      : "Heavy reliance on personal insider authority without verifiable external evidence.",
  };
}

function detectTimelineAssertion(text: string) {
  const matches = findPhraseMatches(text, TIMELINE_PREDICTION_PHRASES, 100);
  const count = countPhrases(text, TIMELINE_PREDICTION_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasMethodology = /based on|according to|analysis|model|forecast|projection|trend/i.test(text);
  let severity = hasMethodology ? 0.35 : 0.65;
  if (count >= 3) severity = hasMethodology ? 0.55 : 0.8;
  if (count >= 5) severity = hasMethodology ? 0.7 : 0.95;

  const anchors = findPhraseAnchors(text, TIMELINE_PREDICTION_PHRASES).slice(0, 3);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: hasMethodology
      ? "Timeline prediction present but appropriately qualified."
      : "Specific timeline predictions without methodological basis.",
  };
}

function detectUnfalsifiableDismissal(text: string) {
  const matches = findPhraseMatches(text, UNFALSIFIABLE_DISMISSAL_PHRASES, 120);
  const count = countPhrases(text, UNFALSIFIABLE_DISMISSAL_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.7;
  if (count >= 2) severity = 0.85;
  if (count >= 3) severity = 1.0;

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 3),
    why: count >= 2
      ? "Multiple unfalsifiable dismissals indicate defensive rather than evidence-based argument."
      : "Pre-emptive dismissal of disagreement indicates unfalsifiable framing.",
  };
}

function detectEmotionalEvidence(text: string) {
  const matches = findPhraseMatches(text, EMOTIONAL_EVIDENCE_PHRASES, 100);
  const count = countPhrases(text, EMOTIONAL_EVIDENCE_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasCausalLink = /because|therefore|which (means|shows|proves)|this (means|shows)/i.test(text);
  let severity = hasCausalLink ? 0.6 : 0.35;
  if (count >= 3) severity = hasCausalLink ? 0.8 : 0.55;
  if (count >= 5) severity = hasCausalLink ? 0.95 : 0.7;

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 3),
    why: hasCausalLink
      ? "Emotional reaction used to support causal assertion."
      : "Emotional language present but not directly used as evidence.",
  };
}

function detectFalsePrecision(text: string) {
  const matches = findRegexMatches(text, FALSE_PRECISION_PHRASES, 80);
  const count = matches.length;
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasCitation = /according to|source:|study|research|\(\d{4}\)|\[\d+\]/i.test(text);
  let severity = hasCitation ? 0.25 : 0.55;
  if (count >= 3) severity = hasCitation ? 0.4 : 0.7;
  if (count >= 5) severity = hasCitation ? 0.5 : 0.85;

  const anchors = findRegexAnchors(text, FALSE_PRECISION_PHRASES).slice(0, 3);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: hasCitation
      ? "Precise figures present with citation signals."
      : "Specific numeric claims without apparent source attribution.",
  };
}

function detectTestimonialStack(text: string) {
  const matches = findPhraseMatches(text, TESTIMONIAL_STACK_PHRASES, 100);
  const count = countPhrases(text, TESTIMONIAL_STACK_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasAmplifier = /all|every|everyone|unanimous|without exception/i.test(text);
  let severity = 0.5;
  if (count >= 3) severity = 0.7;
  if (count >= 5) severity = 0.85;
  if (hasAmplifier) severity = Math.min(1, severity + 0.15);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 3),
    why: hasAmplifier
      ? "Pattern of testimonial stacking with amplifying language."
      : "Multiple personal network references used as social proof.",
  };
}

// ============================================
// DETECTOR FUNCTIONS - CREDIBILITY (10 NEW)
// ============================================
function detectUnnamedExpertAppeal(text: string) {
  const lowerText = text.toLowerCase();
  const uncitedMatches: string[] = [];

  for (const phrase of UNNAMED_EXPERT_PHRASES) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      if (!hasNearbyCitation(text, pos, 150)) {
        const start = Math.max(0, pos - 60);
        const end = Math.min(text.length, pos + phrase.length + 80);
        uncitedMatches.push(text.slice(start, end));
      }
      pos += phrase.length;
    }
  }

  const count = uncitedMatches.length;
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.3;
  if (count >= 2) severity = 0.5;
  if (count >= 4) severity = 0.7;
  if (count >= 6) severity = 0.85;
  if (count >= 8) severity = 0.95;

  return {
    detected: true,
    severity,
    evidence: uncitedMatches.slice(0, 4),
    why: count >= 4
      ? "Multiple appeals to unnamed experts without specific citations undermines verifiability."
      : "Appeals to unnamed experts or studies without specific citations.",
  };
}

function detectConsensusManufacturing(text: string) {
  const matches = findPhraseMatches(text, CONSENSUS_PHRASES, 80);
  const count = countPhrases(text, CONSENSUS_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.4;
  if (count >= 2) severity = 0.55;
  if (count >= 3) severity = 0.7;
  if (count >= 5) severity = 0.85;

  const anchors = findPhraseAnchors(text, CONSENSUS_PHRASES).slice(0, 4);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: count >= 3
      ? "Pattern of manufacturing false consensus through 'everyone knows' rhetoric."
      : "Asserts consensus without evidence that consensus actually exists.",
  };
}

function detectVagueAttribution(text: string) {
  const matches = findPhraseMatches(text, VAGUE_ATTRIBUTION_PHRASES, 80);
  const count = countPhrases(text, VAGUE_ATTRIBUTION_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.25;
  if (count >= 3) severity = 0.45;
  if (count >= 5) severity = 0.6;
  if (count >= 8) severity = 0.75;
  if (count >= 12) severity = 0.9;

  const anchors = findPhraseAnchors(text, VAGUE_ATTRIBUTION_PHRASES).slice(0, 4);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: count >= 5
      ? "Heavy reliance on vague attribution ('some say', 'sources indicate') obscures claim origins."
      : "Uses vague attribution that cannot be verified.",
  };
}

function detectInstitutionalProxy(text: string) {
  const lowerText = text.toLowerCase();
  const uncitedMatches: string[] = [];

  for (const phrase of INSTITUTIONAL_PROXY_PHRASES) {
    const lowerPhrase = phrase.toLowerCase();
    let pos = 0;
    while ((pos = lowerText.indexOf(lowerPhrase, pos)) !== -1) {
      if (!hasNearbyCitation(text, pos, 200)) {
        const start = Math.max(0, pos - 50);
        const end = Math.min(text.length, pos + phrase.length + 100);
        uncitedMatches.push(text.slice(start, end));
      }
      pos += phrase.length;
    }
  }

  const count = uncitedMatches.length;
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.35;
  if (count >= 2) severity = 0.5;
  if (count >= 3) severity = 0.65;
  if (count >= 5) severity = 0.8;

  return {
    detected: true,
    severity,
    evidence: uncitedMatches.slice(0, 4),
    why: "Invokes prestigious institution names without linking to specific, verifiable research.",
  };
}

function detectHerdAuthority(text: string) {
  const matches = findPhraseMatches(text, HERD_AUTHORITY_PHRASES, 80);
  const count = countPhrases(text, HERD_AUTHORITY_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.3;
  if (count >= 2) severity = 0.45;
  if (count >= 4) severity = 0.6;
  if (count >= 6) severity = 0.75;

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: "Uses popularity or crowd size as evidence of truth (argumentum ad populum).",
  };
}

function detectSelectiveExpertise(text: string) {
  const matches = findPhraseMatches(text, SELECTIVE_EXPERTISE_PHRASES, 100);
  const count = countPhrases(text, SELECTIVE_EXPERTISE_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const domainCrossingIndicators = [
    "therefore",
    "which means",
    "this proves",
    "this shows",
    "so you should",
    "so we must",
    "so everyone",
    "so the world",
  ];
  const crossingCount = matches.filter((m) =>
    domainCrossingIndicators.some((ind) => m.toLowerCase().includes(ind))
  ).length;

  let severity = 0.35;
  if (count >= 2) severity = 0.5;
  if (count >= 3) severity = 0.65;
  if (crossingCount >= 1) severity = Math.min(1, severity + 0.2);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: crossingCount > 0
      ? "Expertise in one domain used to claim authority in unrelated areas."
      : "Personal credential asserted as evidence for broader claims.",
  };
}

function detectPhantomStatistic(text: string) {
  const matches = findRegexMatches(text, PHANTOM_STATISTIC_PATTERNS, 80);

  const uncitedMatches = matches.filter((match) => {
    const matchText = match.trim();
    const searchSlice = matchText.length > 60 ? matchText.slice(20, 60) : matchText;
    const pos = text.indexOf(searchSlice);
    return pos === -1 || !hasNearbyCitation(text, pos, 150);
  });

  const count = uncitedMatches.length;
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.4;
  if (count >= 2) severity = 0.55;
  if (count >= 3) severity = 0.7;
  if (count >= 5) severity = 0.85;

  return {
    detected: true,
    severity,
    evidence: uncitedMatches.slice(0, 4),
    why: "Specific statistics cited without source attribution.",
  };
}

function detectAppealToConsequence(text: string) {
  const matches = findPhraseMatches(text, APPEAL_TO_CONSEQUENCE_PHRASES, 100);
  const count = countPhrases(text, APPEAL_TO_CONSEQUENCE_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.4;
  if (count >= 2) severity = 0.55;
  if (count >= 3) severity = 0.7;
  if (count >= 5) severity = 0.85;

  const anchors = findPhraseAnchors(text, APPEAL_TO_CONSEQUENCE_PHRASES).slice(0, 4);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: count >= 3
      ? "Pattern of threatening negative consequences for disbelief rather than presenting evidence."
      : "Argues belief is required to avoid negative consequences (appeal to consequence).",
  };
}

function detectAuthorityByAssociation(text: string) {
  const matches = findPhraseMatches(text, AUTHORITY_BY_ASSOCIATION_PHRASES, 80);
  const count = countPhrases(text, AUTHORITY_BY_ASSOCIATION_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.25;
  if (count >= 2) severity = 0.4;
  if (count >= 4) severity = 0.55;
  if (count >= 6) severity = 0.7;

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: "Borrows credibility through association or endorsement claims.",
  };
}

function detectDismissiveLabeling(text: string) {
  const matches = findPhraseMatches(text, DISMISSIVE_LABELING_PHRASES, 100);
  const count = countPhrases(text, DISMISSIVE_LABELING_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  let severity = 0.45;
  if (count >= 2) severity = 0.6;
  if (count >= 3) severity = 0.75;
  if (count >= 5) severity = 0.9;

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: count >= 3
      ? "Pattern of delegitimizing opposing views through pejorative labeling rather than argument."
      : "Uses dismissive labels to delegitimize opposing viewpoints without addressing substance.",
  };
}

// ============================================
// DETECTOR FUNCTIONS - LOGICAL FALLACIES (5 NEW)
// ============================================
function detectFalseDichotomy(text: string) {
  const matches = findPhraseMatches(text, FALSE_DICHOTOMY_PHRASES, 100);
  const count = countPhrases(text, FALSE_DICHOTOMY_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasAbsolutist = /must|only|never|always|impossible|no choice|no option|no alternative/i.test(text);
  
  let severity = 0.4;
  if (count >= 2) severity = 0.55;
  if (count >= 3) severity = 0.7;
  if (count >= 5) severity = 0.85;
  if (hasAbsolutist && count >= 2) severity = Math.min(1, severity + 0.1);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: count >= 3
      ? "Pattern of false dichotomies forces binary thinking, eliminating nuanced options."
      : "Presents false dichotomy—frames complex issue as binary choice with no middle ground.",
  };
}

function detectSlipperySlope(text: string) {
  const matches = findPhraseMatches(text, SLIPPERY_SLOPE_PHRASES, 120);
  const count = countPhrases(text, SLIPPERY_SLOPE_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasCatastrophe = /disaster|catastrophe|collapse|destruction|ruin|doom|end of|death of|extinction|apocalypse|nightmare|hellscape|dystopia/i.test(text);
  const chainMatches = text.match(/\b(then|leads? to|results? in|causes?|triggers?)\b/gi) || [];
  const hasChain = chainMatches.length >= 3;

  let severity = 0.35;
  if (count >= 2) severity = 0.5;
  if (count >= 3) severity = 0.65;
  if (count >= 5) severity = 0.8;
  if (hasCatastrophe) severity = Math.min(1, severity + 0.15);
  if (hasChain) severity = Math.min(1, severity + 0.1);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: hasCatastrophe
      ? "Slippery slope argument chains to catastrophic outcome without establishing causal necessity."
      : "Slippery slope reasoning—assumes one event inevitably leads to another without proof.",
  };
}

function detectStrawMan(text: string) {
  const matches = findPhraseMatches(text, STRAW_MAN_PHRASES, 120);
  const count = countPhrases(text, STRAW_MAN_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasDismissal = /ridiculous|absurd|stupid|idiotic|nonsense|laughable|pathetic|weak|naive|simplistic|wrong|false|incorrect/i.test(text);

  let severity = 0.4;
  if (count >= 2) severity = 0.55;
  if (count >= 3) severity = 0.7;
  if (count >= 5) severity = 0.85;
  if (hasDismissal && count >= 2) severity = Math.min(1, severity + 0.15);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: hasDismissal
      ? "Straw man argument—mischaracterizes opposing view then dismisses the mischaracterization."
      : "Potential straw man—reframes or paraphrases opposing position in weaker terms.",
  };
}

function detectCircularReasoning(text: string) {
  const matches = findPhraseMatches(text, CIRCULAR_REASONING_PHRASES, 100);
  const count = countPhrases(text, CIRCULAR_REASONING_PHRASES);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasSelfReference = /proves itself|self-evident|by definition|that's just|speaks for itself|is its own/i.test(text);

  let severity = 0.35;
  if (count >= 2) severity = 0.5;
  if (count >= 4) severity = 0.65;
  if (count >= 6) severity = 0.8;
  if (hasSelfReference) severity = Math.min(1, severity + 0.15);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: hasSelfReference
      ? "Circular reasoning—conclusion is assumed in the premise, no independent support."
      : "Potential circular reasoning—argument may assume what it's trying to prove.",
  };
}

function detectMotteBailey(text: string) {
  const matches = findPhraseMatches(text, MOTTE_BAILEY_INDICATORS, 120);
  const count = countPhrases(text, MOTTE_BAILEY_INDICATORS);
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const hasBoldClaim = /will revolutionize|will transform|will change everything|will dominate|is the future|inevitable|undeniable|certain|guaranteed|absolutely|definitely|without question/i.test(text);
  const hasRetreat = /i'm not saying|i didn't say|that's not what|to be fair|technically|in a sense|sort of|kind of|just saying|just asking/i.test(text);

  let severity = 0.3;
  if (count >= 2) severity = 0.45;
  if (count >= 4) severity = 0.6;
  if (count >= 6) severity = 0.75;
  if (hasBoldClaim && hasRetreat) severity = Math.min(1, severity + 0.2);

  return {
    detected: true,
    severity,
    evidence: matches.slice(0, 4),
    why: hasBoldClaim && hasRetreat
      ? "Motte-and-bailey pattern—makes bold claims then retreats to defensible position when challenged."
      : "Contains hedging language that may indicate retreat from stronger claims.",
  };
}

// ============================================
// DETECTOR FUNCTIONS - v0.5.0 NEW (4)
// ============================================

/**
 * EXEC_MANUFACTURED_URGENCY
 * Trigger: ≥2 of 3 groups present (deadline + cost-of-delay + action request)
 * Severity: 2 groups → Medium, 3 groups → High
 */
function detectManufacturedUrgency(text: string) {
  const lowerText = text.toLowerCase();

  // Detect each group
  const deadlineMatches = findPhraseMatches(text, MANUFACTURED_URGENCY_DEADLINE, 80);
  const hasDeadline = deadlineMatches.length > 0;
  // Also check for explicit calendar dates tied to execution
  const hasExplicitDate = /\bby\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}/i.test(text)
    || /\bby\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+\d{1,2}/i.test(text)
    || /\bby\s+Q[1-4]\s+\d{4}/i.test(text);
  const groupA = hasDeadline || hasExplicitDate;

  const costMatches = findPhraseMatches(text, MANUFACTURED_URGENCY_COST_OF_DELAY, 80);
  const groupB = costMatches.length > 0;

  const actionMatches = findPhraseMatches(text, MANUFACTURED_URGENCY_ACTION, 80);
  const groupC = actionMatches.length > 0;

  const groupCount = [groupA, groupB, groupC].filter(Boolean).length;
  if (groupCount < 2) return { detected: false, severity: 0, evidence: [], why: "" };

  // Collect all evidence
  const allEvidence = [...deadlineMatches, ...costMatches, ...actionMatches];

  let severity: number;
  if (groupCount === 3) {
    severity = 0.7; // HIGH
    // Amplify if strong cost-of-delay numbers present
    if (/\$[\d,]+.*(?:per|each|every)\s+(?:month|day|week)/i.test(text)) {
      severity = 0.8;
    }
  } else {
    severity = 0.45; // MEDIUM
  }

  const deadlineAnchors = findPhraseAnchors(text, MANUFACTURED_URGENCY_DEADLINE).slice(0, 2);
  const costAnchors = findPhraseAnchors(text, MANUFACTURED_URGENCY_COST_OF_DELAY).slice(0, 1);
  const actionAnchors = findPhraseAnchors(text, MANUFACTURED_URGENCY_ACTION).slice(0, 1);
  const anchors = [...deadlineAnchors, ...costAnchors, ...actionAnchors]
    .sort((a, b) => a.charStart - b.charStart)
    .slice(0, 4);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: groupCount === 3
      ? "Manufactured urgency pattern: deadline + cost of delay + action request creates artificial time pressure to force decision."
      : `Urgency pattern detected: ${groupA ? "deadline" : ""}${groupA && groupB ? " + " : ""}${groupB ? "cost of delay" : ""}${(groupA || groupB) && groupC ? " + " : ""}${groupC ? "action request" : ""} present without full justification.`,
  };
}

/**
 * EXEC_SCORING_WITHOUT_METHODOLOGY
 * Trigger: Scoring/ranking language present AND methodology disclosure absent
 * Severity: Medium default, High if financial or vendor selection context
 */
function detectScoringWithoutMethodology(text: string) {
  const lowerText = text.toLowerCase();

  // Detect scoring language
  let scoringDetected = false;
  let scoringEvidence: string[] = [];

  for (const signal of SCORING_LANGUAGE) {
    if (lowerText.includes(signal.toLowerCase())) {
      scoringDetected = true;
      const matches = findPhraseMatches(text, [signal], 80);
      scoringEvidence.push(...matches);
    }
  }

  // Also check numeric score patterns
  for (const pattern of SCORING_NUMERIC_PATTERNS) {
    const regex = new RegExp(pattern.source, pattern.flags);
    if (regex.test(text)) {
      scoringDetected = true;
      const matches = findRegexMatches(text, [pattern], 80);
      scoringEvidence.push(...matches);
    }
  }

  if (!scoringDetected) return { detected: false, severity: 0, evidence: [], why: "" };

  // Check for methodology disclosure
  const hasMethodology = METHODOLOGY_SIGNALS.some((signal) =>
    lowerText.includes(signal.toLowerCase())
  );

  if (hasMethodology) return { detected: false, severity: 0, evidence: [], why: "" };

  // Scoring present, methodology absent → flag
  const isFinancialContext = hasFinancialDecisionContext(text);
  const severity = isFinancialContext ? 0.65 : 0.45;

  return {
    detected: true,
    severity,
    evidence: scoringEvidence.slice(0, 4),
    why: isFinancialContext
      ? "Scoring/ranking used in financial or vendor selection context without disclosed methodology, weights, or evaluator credentials."
      : "Scoring or ranking presented without disclosed methodology, sample size, or evaluation criteria.",
  };
}

/**
 * EXEC_ROI_DECISION_DRIVER
 * Trigger: ROI/financial return language + approval/budget context in same section
 * Severity: High if tied to $1M+, otherwise Medium
 */
function detectROIDecisionDriver(text: string) {
  const lowerText = text.toLowerCase();

  // Check for ROI language
  const roiMatches: string[] = [];
  let hasROI = false;
  for (const phrase of ROI_LANGUAGE) {
    if (lowerText.includes(phrase.toLowerCase())) {
      hasROI = true;
      const matches = findPhraseMatches(text, [phrase], 80);
      roiMatches.push(...matches);
    }
  }

  if (!hasROI) return { detected: false, severity: 0, evidence: [], why: "" };

  // Check for approval context
  let hasApprovalContext = false;
  for (const phrase of ROI_APPROVAL_CONTEXT) {
    if (lowerText.includes(phrase.toLowerCase())) {
      hasApprovalContext = true;
      break;
    }
  }

  if (!hasApprovalContext) return { detected: false, severity: 0, evidence: [], why: "" };

  // Both present → check dollar magnitude for severity
  const highValueMatch = text.match(
    /\$[\d,]+(?:\.\d{1,2})?\s*(?:million|billion|M|B)/gi
  );
  const isHighValue = highValueMatch && highValueMatch.length > 0;

  // Also check for million/billion without $ sign
  const implicitHighValue = /\d+\s*(?:million|billion)\s*(?:dollar|in\s+(?:savings|revenue|cost))/i.test(text);

  const severity = isHighValue || implicitHighValue ? 0.7 : 0.45;

  return {
    detected: true,
    severity,
    evidence: roiMatches.slice(0, 4),
    why: isHighValue || implicitHighValue
      ? "ROI/financial return claim directly supports high-value budget decision. Verify source data and calculation methodology."
      : "ROI or cost-benefit claim tied to approval request. Verify underlying assumptions and data sources.",
  };
}

/**
 * EXEC_MODEL_OUTPUT_AS_FACT
 * Trigger: 2+ numeric values + inferential language + no nearby citation
 * Severity: Medium (High if financial decision context)
 */
function detectModelOutputAsFact(text: string) {
  const lowerText = text.toLowerCase();

  // Split into sentences and check each
  const sentenceRegex = /[^.!?]*[.!?]+(?:\s|$)|[^.!?]+$/g;
  const flaggedSentences: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = sentenceRegex.exec(text)) !== null) {
    const sentence = match[0].trim();
    if (sentence.length < 20) continue;

    // Check: 2+ numeric values
    const numCount = countNumericValues(sentence);
    if (numCount < 2) continue;

    // Check: inferential language
    const lowerSentence = sentence.toLowerCase();
    const hasInferential = MODEL_INFERENTIAL_LANGUAGE.some((phrase) =>
      lowerSentence.includes(phrase.toLowerCase())
    );
    if (!hasInferential) continue;

    // Check: no nearby citation
    const sentenceStart = match.index;
    if (hasNearbyCitationOrAppendix(text, sentenceStart, 200)) continue;

    // This sentence is a model output presented as fact
    const start = Math.max(0, sentenceStart - 40);
    const end = Math.min(text.length, sentenceStart + sentence.length + 40);
    flaggedSentences.push(text.slice(start, end));
  }

  const count = flaggedSentences.length;
  if (count === 0) return { detected: false, severity: 0, evidence: [], why: "" };

  const isFinancialContext = hasFinancialDecisionContext(text);
  let severity = isFinancialContext ? 0.6 : 0.4;
  if (count >= 2) severity = isFinancialContext ? 0.75 : 0.55;
  if (count >= 4) severity = isFinancialContext ? 0.85 : 0.65;

  const anchors = flaggedSentences.map((sentenceText) => {
    const charStart = text.indexOf(sentenceText.trim().slice(0, 40));
    return {
      phrase: sentenceText.trim().slice(0, 40),
      sentenceText,
      charStart: charStart >= 0 ? charStart : 0,
      charEnd: charStart >= 0 ? charStart + sentenceText.trim().length : sentenceText.length,
    };
  }).slice(0, 4);
  const evidence = anchors.map(a => a.sentenceText);

  return {
    detected: true,
    severity,
    evidence,
    anchors,
    why: isFinancialContext
      ? "Calculated financial conclusion presented as finding without disclosing model inputs or methodology. Multiple numbers chained through inferential language."
      : "Multi-number inference presented as established fact. Underlying calculation methodology and inputs not disclosed.",
  };
}

// ============================================
// SEVERITY CLASSIFICATION
// ============================================
function classifySeverity(raw: number): "LOW" | "MED" | "HIGH" | "CRITICAL" {
  if (raw >= 0.75) return "CRITICAL";
  if (raw >= 0.5) return "HIGH";
  if (raw >= 0.25) return "MED";
  return "LOW";
}

// ============================================
// MAIN EVALUATION FUNCTION
// ============================================
export async function evaluateExecutive(
  text: string,
  lens: "EXEC" | "COMPLIANCE" = "EXEC"
) {
  const run_id = `run_${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const input_hash = hashText(text);

  // ============================================
  // STEP 1: SEGMENT DOCUMENT
  // ============================================
  const sections = segmentDocument(text);

  // ============================================
  // STEP 2: RUN EXISTING REASON CODES (28 detectors)
  // ============================================
  const d1 = detectCausalAssertion(text);
  const d2 = detectForwardDominance(text);
  const d3 = detectSuperlative(text);
  const d4 = detectHistoricalShock(text);
  const d5 = detectAnecdotal(text);
  const d6 = detectSlopeAssertion(text);
  const d7 = detectSectorSweep(text);
  const d8 = detectInsiderAuthority(text);
  const d9 = detectTimelineAssertion(text);
  const d10 = detectUnfalsifiableDismissal(text);
  const d11 = detectEmotionalEvidence(text);
  const d12 = detectFalsePrecision(text);
  const d13 = detectTestimonialStack(text);
  const d14 = detectUnnamedExpertAppeal(text);
  const d15 = detectConsensusManufacturing(text);
  const d16 = detectVagueAttribution(text);
  const d17 = detectInstitutionalProxy(text);
  const d18 = detectHerdAuthority(text);
  const d19 = detectSelectiveExpertise(text);
  const d20 = detectPhantomStatistic(text);
  const d21 = detectAppealToConsequence(text);
  const d22 = detectAuthorityByAssociation(text);
  const d23 = detectDismissiveLabeling(text);
  const d24 = detectFalseDichotomy(text);
  const d25 = detectSlipperySlope(text);
  const d26 = detectStrawMan(text);
  const d27 = detectCircularReasoning(text);
  const d28 = detectMotteBailey(text);

  // ============================================
  // STEP 2b: RUN NEW REASON CODES (4 detectors)
  // ============================================
  const d29 = detectManufacturedUrgency(text);
  const d30 = detectScoringWithoutMethodology(text);
  const d31 = detectROIDecisionDriver(text);
  const d32 = detectModelOutputAsFact(text);
  const d33 = detectContradictions(text, sections);
         const d34 = detectExtractability(text);

  const reasons: Array<{
    code: string;
    severity: "LOW" | "MED" | "HIGH" | "CRITICAL";
    severity_raw: number;
    why: string;
    evidence: string[];
    tags: string[];
    occurrences: Array<{ id: string; start: number; end: number; text: string }>;
  }> = [];

  const detectorResults = [
    { code: "EXEC_CAUSAL_ASSERTION_NO_EVIDENCE", result: d1, tags: ["structure", "evidence"] },
    { code: "EXEC_FORWARD_DOMINANCE_CLAIM", result: d2, tags: ["exposure", "forward-looking"] },
    { code: "EXEC_SUPERLATIVE_WITHOUT_EVIDENCE", result: d3, tags: ["evidence", "hype"] },
    { code: "EXEC_HISTORICAL_SHOCK_PARALLEL", result: d4, tags: ["emotional", "manipulation"] },
    { code: "EXEC_ANECDOTAL_EVIDENCE_SUBSTITUTION", result: d5, tags: ["evidence", "structure"] },
    { code: "EXEC_FORECAST_SLOPE_ASSERTION", result: d6, tags: ["exposure", "extrapolation"] },
    { code: "EXEC_SECTOR_SWEEP_GENERALIZATION", result: d7, tags: ["structure", "scope"] },
    { code: "EXEC_INSIDER_AUTHORITY_SUBSTITUTION", result: d8, tags: ["credibility", "evidence"] },
    { code: "EXEC_TIMELINE_ASSERTION_NO_BASIS", result: d9, tags: ["exposure", "prediction"] },
    { code: "EXEC_UNFALSIFIABLE_DISMISSAL", result: d10, tags: ["structure", "manipulation"] },
    { code: "EXEC_EMOTIONAL_REACTION_AS_EVIDENCE", result: d11, tags: ["evidence", "emotional"] },
    { code: "EXEC_FALSE_PRECISION", result: d12, tags: ["evidence", "credibility"] },
    { code: "EXEC_TESTIMONIAL_STACK", result: d13, tags: ["evidence", "social-proof"] },
    { code: "EXEC_UNNAMED_EXPERT_APPEAL", result: d14, tags: ["credibility", "attribution"] },
    { code: "EXEC_CONSENSUS_MANUFACTURING", result: d15, tags: ["credibility", "manipulation"] },
    { code: "EXEC_VAGUE_ATTRIBUTION", result: d16, tags: ["credibility", "attribution"] },
    { code: "EXEC_INSTITUTIONAL_PROXY", result: d17, tags: ["credibility", "appeal-to-authority"] },
    { code: "EXEC_HERD_AUTHORITY", result: d18, tags: ["credibility", "social-proof"] },
    { code: "EXEC_SELECTIVE_EXPERTISE", result: d19, tags: ["credibility", "domain-crossing"] },
    { code: "EXEC_PHANTOM_STATISTIC", result: d20, tags: ["credibility", "evidence"] },
    { code: "EXEC_APPEAL_TO_CONSEQUENCE", result: d21, tags: ["manipulation", "fear"] },
    { code: "EXEC_AUTHORITY_BY_ASSOCIATION", result: d22, tags: ["credibility", "name-dropping"] },
    { code: "EXEC_DISMISSIVE_LABELING", result: d23, tags: ["manipulation", "ad-hominem"] },
    { code: "EXEC_FALSE_DICHOTOMY", result: d24, tags: ["logic", "fallacy"] },
    { code: "EXEC_SLIPPERY_SLOPE", result: d25, tags: ["logic", "fallacy", "fear"] },
    { code: "EXEC_STRAW_MAN", result: d26, tags: ["logic", "fallacy", "manipulation"] },
    { code: "EXEC_CIRCULAR_REASONING", result: d27, tags: ["logic", "fallacy", "structure"] },
    { code: "EXEC_MOTTE_BAILEY", result: d28, tags: ["logic", "fallacy", "evasion"] },
    // v0.5.0 NEW
    { code: "EXEC_MANUFACTURED_URGENCY", result: d29, tags: ["manipulation", "urgency", "decision"] },
    { code: "EXEC_SCORING_WITHOUT_METHODOLOGY", result: d30, tags: ["evidence", "methodology", "decision"] },
    { code: "EXEC_ROI_DECISION_DRIVER", result: d31, tags: ["evidence", "financial", "decision"] },
    { code: "EXEC_MODEL_OUTPUT_AS_FACT", result: d32, tags: ["evidence", "calculation", "decision"] },
    { code: "EXEC_INTERNAL_CONTRADICTION", result: d33, tags: ["structure", "credibility", "consistency"] },
         { code: "EXEC_EXTRACTABILITY_RISK", result: d34, tags: ["exposure", "narrative", "quotability"] },
  ];

  // ============================================
  // STEP 4b: BUILD DOCUMENT MAP
  // ============================================
  const document_map = buildDocumentMap(text);

  for (const { code, result, tags } of detectorResults) {
    if (result.detected) {
      let occurrences;
      const resultAny = result as any;
      if (resultAny.anchors && resultAny.anchors.length > 0) {
        occurrences = resultAny.anchors.map((a: { charStart: number; charEnd: number; sentenceText: string }, i: number) => ({
          id: `occ-${code}-${i}`,
          start: a.charStart,
          end: a.charEnd,
          text: text.slice(a.charStart, a.charEnd),
        }));
      } else {
        if (process.env.NODE_ENV !== "production") {
          console.warn(`[occurrence-fallback] ${code} still using legacy evidence->indexOf path`);
        }
        occurrences = [];
        const isWordBoundary = (ch: string) => /[\s\n\r.,;:!?""''()[\]{}<>\/\\—–\-]/.test(ch);
        result.evidence.forEach((ev: string, i: number) => {
          let idx = text.indexOf(ev);
          if (idx < 0 && ev.endsWith("...")) {
            idx = text.indexOf(ev.slice(0, -3));
          }
          if (idx < 0) return; // skip — unknown position is worse than no occurrence
          // FIX 2: skip mid-word start matches (both sides must be word chars)
          if (idx > 0 && !isWordBoundary(text[idx - 1]) && !isWordBoundary(text[idx])) return;
          // FIX 3: extend end to next word boundary
          let end = idx + ev.length;
          while (end < text.length && !isWordBoundary(text[end])) {
            end++;
          }
          occurrences.push({
            id: `occ-${code}-${i}`,
            start: idx,
            end,
            text: text.slice(idx, end),
          });
        });
      }
      reasons.push({
        code,
        severity: classifySeverity(result.severity),
        severity_raw: result.severity,
        why: result.why,
        evidence: result.evidence,
        tags,
        occurrences,
      });
    }
  }

  // Sort by severity descending
  const sortedReasons = reasons.sort((a, b) => b.severity_raw - a.severity_raw);

  // Severity values for scoring
  const s1 = d1.severity, s2 = d2.severity, s3 = d3.severity, s4 = d4.severity;
  const s5 = d5.severity, s6 = d6.severity, s7 = d7.severity, s8 = d8.severity;
  const s9 = d9.severity, s10 = d10.severity, s11 = d11.severity, s12 = d12.severity;
  const s13 = d13.severity, s14 = d14.severity, s15 = d15.severity, s16 = d16.severity;
  const s17 = d17.severity, s18 = d18.severity, s19 = d19.severity, s20 = d20.severity;
  const s21 = d21.severity, s22 = d22.severity, s23 = d23.severity;
  const s24 = d24.severity, s25 = d25.severity, s26 = d26.severity;
  const s27 = d27.severity, s28 = d28.severity;
  // v0.5.0 NEW severities
  const s29 = d29.severity, s30 = d30.severity, s31 = d31.severity, s32 = d32.severity;
  const s33 = d33.severity;
         const s34 = d34.severity;

  // Calculate base scores with all 32 detectors
  // ORIGINAL 28 weights UNCHANGED — new codes are ADDITIVE
  const structuralPenaltyBase =
    s1 * 0.10 + s5 * 0.07 + s7 * 0.12 + s10 * 0.12 + s15 * 0.12 + s16 * 0.08 + s23 * 0.12 + s19 * 0.08 +
    s24 * 0.10 + s26 * 0.10 + s27 * 0.10 + s28 * 0.08 +
    // v0.5.0 additive
    s30 * 0.08 + // scoring without methodology weakens structural integrity
    s33 * 0.12; // internal contradictions directly undermine structural integrity

  const evidencePenaltyBase =
    s3 * 0.07 + s5 * 0.07 + s8 * 0.07 + s11 * 0.07 + s12 * 0.08 + s13 * 0.08 +
    s14 * 0.12 + s17 * 0.08 + s18 * 0.07 + s20 * 0.12 + s27 * 0.08 +
    // v0.5.0 additive
    s31 * 0.10 + s32 * 0.10 + // ROI driver and model-as-fact undermine evidence quality
    s33 * 0.08; // contradictions weaken evidence consistency

  const exposurePenaltyBase =
    s2 * 0.07 + s4 * 0.08 + s6 * 0.10 + s7 * 0.08 + s9 * 0.10 + s10 * 0.08 +
    s15 * 0.08 + s19 * 0.07 + s21 * 0.10 + s22 * 0.07 + s25 * 0.10 + s24 * 0.07 +
    // v0.5.0 additive
    s29 * 0.10 + s31 * 0.07 + // manufactured urgency and ROI driving increase exposure
    // v0.7.0 additive
    s34 * 0.15; // high extractability directly increases exposure risk

  // ============================================
  // PATTERN STACKING PENALTY (UNCHANGED LOGIC)
  // ============================================
  const credibilityHits = [d14, d15, d16, d17, d18, d19, d20, d21, d22, d23]
    .filter(d => d.detected).length;
  
  const logicFallacyHits = [d24, d25, d26, d27, d28]
    .filter(d => d.detected).length;
  
  const manipulationHits = sortedReasons
    .filter(r => r.tags.includes("manipulation") || r.tags.includes("emotional") || r.tags.includes("fear"))
    .length;
  
  const evidenceGapHits = sortedReasons
    .filter(r => r.tags.includes("evidence") || r.tags.includes("attribution"))
    .length;
  
  const criticalHits = sortedReasons
    .filter(r => r.severity === "CRITICAL").length;

  // NEW: count decision-tagged detector hits
  const decisionHits = sortedReasons
    .filter(r => r.tags.includes("decision")).length;
  
  let stackingMultiplier = 1.0;
  
  if (credibilityHits >= 3) stackingMultiplier += 0.15;
  if (credibilityHits >= 5) stackingMultiplier += 0.15;
  if (credibilityHits >= 7) stackingMultiplier += 0.10;
  
  if (logicFallacyHits >= 2) stackingMultiplier += 0.15;
  if (logicFallacyHits >= 3) stackingMultiplier += 0.15;
  if (logicFallacyHits >= 4) stackingMultiplier += 0.10;
  
  if (manipulationHits >= 3) stackingMultiplier += 0.15;
  if (manipulationHits >= 5) stackingMultiplier += 0.10;
  
  if (evidenceGapHits >= 4) stackingMultiplier += 0.10;
  if (evidenceGapHits >= 6) stackingMultiplier += 0.10;
  
  if (criticalHits >= 2) stackingMultiplier += 0.15;
  if (criticalHits >= 4) stackingMultiplier += 0.15;
  if (criticalHits >= 6) stackingMultiplier += 0.10;

  // v0.5.0: decision pattern stacking
  if (decisionHits >= 2) stackingMultiplier += 0.10;
  if (decisionHits >= 3) stackingMultiplier += 0.10;

  const structuralPenalty = structuralPenaltyBase * stackingMultiplier;
  const evidencePenalty = evidencePenaltyBase * stackingMultiplier;
  const exposurePenalty = exposurePenaltyBase * stackingMultiplier;

  const structural_integrity = Math.round(Math.max(0, 100 - structuralPenalty * 100));
  const evidence_support = Math.round(Math.max(0, 100 - evidencePenalty * 100));
  const exposure_risk = Math.round(Math.min(100, exposurePenalty * 120));

  const scores = { structural_integrity, evidence_support, exposure_risk };

  // ============================================
  // VERDICT + THRESHOLDS (extended for v0.5.0)
  // ============================================
  let verdict: "PASS" | "WARN" | "FAIL" = "PASS";
  const thresholds_triggered: string[] = [];

  const maxSeverity = Math.max(
    s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13,
    s14, s15, s16, s17, s18, s19, s20, s21, s22, s23,
    s24, s25, s26, s27, s28,
    s29, s30, s31, s32,
    s33,
    s34
  );

  // FAIL conditions
  const failMax = maxSeverity >= 0.75;
  const failStructural = structural_integrity < 40;
  const failEvidence = evidence_support < 30;
  const failSlope = s6 >= 0.65;
  const failSectorSweep = s7 >= 0.7;
  const failUnfalsifiable = s10 >= 0.7;
  const failConsensus = s15 >= 0.7;
  const failAppealConsequence = s21 >= 0.7;
  const failDismissive = s23 >= 0.75;

  if (failMax) thresholds_triggered.push("FAIL_CRITICAL_SEVERITY");
  if (failStructural) thresholds_triggered.push("FAIL_LOW_STRUCTURAL_INTEGRITY");
  if (failEvidence) thresholds_triggered.push("FAIL_LOW_EVIDENCE_SUPPORT");
  if (failSlope) thresholds_triggered.push("FAIL_SLOPE_EXTRAPOLATION");
  if (failSectorSweep) thresholds_triggered.push("FAIL_SECTOR_SWEEP");
  if (failUnfalsifiable) thresholds_triggered.push("FAIL_UNFALSIFIABLE_DISMISSAL");
  if (failConsensus) thresholds_triggered.push("FAIL_CONSENSUS_MANUFACTURING");
  if (failAppealConsequence) thresholds_triggered.push("FAIL_APPEAL_TO_CONSEQUENCE");
  if (failDismissive) thresholds_triggered.push("FAIL_DISMISSIVE_LABELING");
  
  if (credibilityHits >= 5) thresholds_triggered.push("FAIL_CREDIBILITY_PATTERN_STACK");
  if (criticalHits >= 4) thresholds_triggered.push("FAIL_CRITICAL_PATTERN_STACK");
  if (stackingMultiplier >= 1.5) thresholds_triggered.push("FAIL_COMPOUND_MANIPULATION");
  
  if (s24 >= 0.7) thresholds_triggered.push("FAIL_FALSE_DICHOTOMY");
  if (s25 >= 0.7) thresholds_triggered.push("FAIL_SLIPPERY_SLOPE");
  if (s26 >= 0.7) thresholds_triggered.push("FAIL_STRAW_MAN");
  if (logicFallacyHits >= 3) thresholds_triggered.push("FAIL_LOGIC_FALLACY_STACK");

  // v0.5.0 FAIL thresholds
  if (s29 >= 0.7) thresholds_triggered.push("FAIL_MANUFACTURED_URGENCY");
  if (s31 >= 0.7) thresholds_triggered.push("FAIL_ROI_DECISION_DRIVER");
  if (decisionHits >= 3) thresholds_triggered.push("FAIL_DECISION_PATTERN_STACK");

  if (
    failMax || failStructural || failEvidence || failSlope || failSectorSweep ||
    failUnfalsifiable || failConsensus || failAppealConsequence || failDismissive ||
    credibilityHits >= 5 || criticalHits >= 4 || stackingMultiplier >= 1.5 ||
    s24 >= 0.7 || s25 >= 0.7 || s26 >= 0.7 || logicFallacyHits >= 3 ||
    s29 >= 0.7 || s31 >= 0.7 || decisionHits >= 3 ||
    s33 >= 0.7
  ) {
    verdict = "FAIL";
  }

  // WARN conditions
  if (verdict !== "FAIL") {
    const warnMax = maxSeverity >= 0.5;
    const warnStructural = structural_integrity < 55;
    const warnEvidence = evidence_support < 45;
    const warnHistoricalShock = s4 >= 0.5;
    const warnAnecdotal = s5 >= 0.5;
    const warnSlope = s6 >= 0.45;
    const warnInsider = s8 >= 0.40;
    const warnTimeline = s9 >= 0.40;
    const warnEmotional = s11 >= 0.35;
    const warnPrecision = s12 >= 0.40;
    const warnTestimonial = s13 >= 0.40;
    const warnUnnamedExpert = s14 >= 0.45;
    const warnConsensus = s15 >= 0.5;
    const warnVague = s16 >= 0.45;
    const warnPhantom = s20 >= 0.45;
    const warnAppeal = s21 >= 0.5;

    if (warnMax) thresholds_triggered.push("WARN_HIGH_REASON_PRESENT");
    if (warnStructural) thresholds_triggered.push("WARN_MED_STRUCTURAL_INTEGRITY");
    if (warnEvidence) thresholds_triggered.push("WARN_LOW_EVIDENCE_SUPPORT");
    if (warnHistoricalShock) thresholds_triggered.push("WARN_HISTORICAL_SHOCK_FRAMING");
    if (warnAnecdotal) thresholds_triggered.push("WARN_ANECDOTAL_EVIDENCE");
    if (warnSlope) thresholds_triggered.push("WARN_SLOPE_PROJECTION");
    if (warnInsider) thresholds_triggered.push("WARN_INSIDER_AUTHORITY");
    if (warnTimeline) thresholds_triggered.push("WARN_TIMELINE_ASSERTION");
    if (warnEmotional) thresholds_triggered.push("WARN_EMOTIONAL_EVIDENCE");
    if (warnPrecision) thresholds_triggered.push("WARN_FALSE_PRECISION");
    if (warnTestimonial) thresholds_triggered.push("WARN_TESTIMONIAL_STACK");
    if (warnUnnamedExpert) thresholds_triggered.push("WARN_UNNAMED_EXPERT");
    if (warnConsensus) thresholds_triggered.push("WARN_CONSENSUS_CLAIM");
    if (warnVague) thresholds_triggered.push("WARN_VAGUE_ATTRIBUTION");
    if (warnPhantom) thresholds_triggered.push("WARN_PHANTOM_STATISTIC");
    if (warnAppeal) thresholds_triggered.push("WARN_APPEAL_TO_CONSEQUENCE");
    
    if (credibilityHits >= 3) thresholds_triggered.push("WARN_CREDIBILITY_PATTERN_STACK");
    if (criticalHits >= 2) thresholds_triggered.push("WARN_CRITICAL_PATTERN_STACK");
    if (stackingMultiplier >= 1.3) thresholds_triggered.push("WARN_COMPOUND_MANIPULATION");
    
    if (s24 >= 0.5) thresholds_triggered.push("WARN_FALSE_DICHOTOMY");
    if (s25 >= 0.5) thresholds_triggered.push("WARN_SLIPPERY_SLOPE");
    if (s26 >= 0.5) thresholds_triggered.push("WARN_STRAW_MAN");
    if (s27 >= 0.5) thresholds_triggered.push("WARN_CIRCULAR_REASONING");
    if (s28 >= 0.5) thresholds_triggered.push("WARN_MOTTE_BAILEY");
    if (logicFallacyHits >= 2) thresholds_triggered.push("WARN_LOGIC_FALLACY_STACK");

    // v0.5.0 WARN thresholds
    if (s29 >= 0.4) thresholds_triggered.push("WARN_MANUFACTURED_URGENCY");
    if (s30 >= 0.4) thresholds_triggered.push("WARN_SCORING_WITHOUT_METHODOLOGY");
    if (s31 >= 0.4) thresholds_triggered.push("WARN_ROI_DECISION_DRIVER");
    if (s32 >= 0.4) thresholds_triggered.push("WARN_MODEL_OUTPUT_AS_FACT");
  if (decisionHits >= 2) thresholds_triggered.push("WARN_DECISION_PATTERN_STACK");
    if (s33 >= 0.4) thresholds_triggered.push("WARN_INTERNAL_CONTRADICTION");
    if (s34 >= 0.5) thresholds_triggered.push("WARN_EXTRACTABILITY_RISK");

    if (
      warnMax || warnStructural || warnEvidence || warnHistoricalShock ||
      warnAnecdotal || warnSlope || warnInsider || warnTimeline || warnEmotional ||
      warnPrecision || warnTestimonial || warnUnnamedExpert || warnConsensus ||
      warnVague || warnPhantom || warnAppeal ||
      credibilityHits >= 3 || criticalHits >= 2 || stackingMultiplier >= 1.3 ||
      s24 >= 0.5 || s25 >= 0.5 || s26 >= 0.5 || s27 >= 0.5 || s28 >= 0.5 || logicFallacyHits >= 2 ||
      s29 >= 0.4 || s30 >= 0.4 || s31 >= 0.4 || s32 >= 0.4 || decisionHits >= 2
    ) {
      verdict = "WARN";
    }
  }

  // ============================================
  // STEP 3: RUN NEW EXTRACTORS
  // ============================================
  const namedClaims = extractNamedClaims(text, sections);
  const decisionPoints = extractDecisionPoints(text, sections);
  const internalEvidence = extractInternalEvidence(text, sections);
  const methodologyGaps = extractMethodologyGaps(text, sections);

  // ============================================
  // STEP 4: RUN LINKER
  // ============================================
  const decisionSupportMap = buildDecisionSupportMap(
    decisionPoints,
    namedClaims,
    sortedReasons.map((r) => ({
      code: r.code,
      severity: r.severity,
      severity_raw: r.severity_raw,
      evidence: r.evidence,
    }))
  );

  // ============================================
  // STEP 6: RETURN EXTENDED REPORT
  // ============================================
  const receipt = {
    run_id,
    engine_version: ENGINE_VERSION,
    timestamp_utc: nowUtcIso(),
    input_hash,
  };

  return {
    lens,
    verdict,
    reasons: sortedReasons,
    scores,
    thresholds_triggered,
    // v0.5.0 NEW: Extraction layer
   extractions: {
      namedClaims: namedClaims,
        decisionPoints: decisionPoints,
        internalEvidence: internalEvidence,
        methodologyGaps: methodologyGaps,
      extractability: {
        sentences: d34.sentences,
        stats: d34.stats,
      },
    },
    // v0.5.0 NEW: Decision support links
    links: {
      decisionSupportMap,
    },
    document_map,
    receipt,
  };
}