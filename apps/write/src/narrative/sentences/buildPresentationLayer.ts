/**
 * Builds the Phase 1 sentence presentation layer from relay chain data.
 * Engine-owned. Deterministic. Same input = same output.
 */
import type { RelayHop } from '../../verification/runtime/relay/contracts';
import { selectSentence } from './selectSentence';
import {
  HERO_STABLE_MOSTLY_FAILING_POOL,
  HERO_STABLE_HIGH_FRICTION_POOL,
  HERO_STABLE_LOW_FRICTION_POOL,
  HERO_UNSTABLE_POOL,
  HERO_MAJORITY_PASSING_POOL,
  SPOT_ON_RELEVANCE_GAP_POOL,
  SPOT_ON_ASK_AMBIGUITY_POOL,
  SPOT_ON_SELF_FOCUS_DENSITY_POOL,
  SPOT_ON_GENERICITY_POOL,
  SPOT_ON_CONTEXT_RESET_POOL,
  SPOT_ON_EXTRACTION_PRESSURE_POOL,
  FRICTION_VALUE_TRANSLATION_POOL,
  FRICTION_TIMING_OBSCURITY_POOL,
  FRICTION_CONTEXT_OMISSION_POOL,
  FRICTION_CONTEXT_CARRYOVER_POOL,
  FRICTION_RELATIONAL_MEMORY_POOL,
  FRICTION_DECISION_THREAD_POOL,
  FRICTION_EMOTIONAL_PRECISION_POOL,
  FRICTION_RTI_BLOCKED_POOL,
  WORTH_MEANING_HELD_HIGH_FRICTION_POOL,
  WORTH_HIGH_FRICTION_WEAK_THREAD_POOL,
  WORTH_ASKING_BEFORE_EARNING_POOL,
  WORTH_ALL_PASSING_POOL,
  WORTH_SHORT_CLAIMABLE_POOL,
  WORTH_ONE_PASSING_MOST_NOT_POOL,
  AT_A_GLANCE_OPENER_POOL,
  BAND_LABEL_MAP,
  ZOOM_IN_OPENER_POOL,
  ZOOM_IN_DOCTRINE_INTRO,
} from './pools';

export type SentenceField = {
  sentence: string;
  poolKey: string;
  index: number;
  seed: string;
};

export type AtAGlanceRow = {
  doctrineId: string;
  band: string;
  bandLabel: string;
  score: number;
  truthState: string;
  resolutionClass: string;
  potentialLabel: string;
  truthLabel: string;
};

export type PresentationLayer = {
  heroVerdict: SentenceField;
  spotOn: SentenceField;
  effortCheck: SentenceField;
  worthAdjusting: SentenceField;
  atAGlance: {
    opener: SentenceField;
    rows: AtAGlanceRow[];
  };
  zoom: {
    opener: SentenceField;
    doctrineIntros: Record<string, string>;
  };
};

function getScore(chain: RelayHop[], id: string): number {
  const hop = chain.find(h => h.doctrineId === id);
  return hop ? hop.result.scores.final : 0;
}

function getBand(chain: RelayHop[], id: string): string {
  const hop = chain.find(h => h.doctrineId === id);
  return hop ? hop.result.band : '';
}

function getTruth(chain: RelayHop[], id: string): string {
  const hop = chain.find(h => h.doctrineId === id);
  return hop ? hop.result.doctrineTruthState : '';
}

function getResolution(chain: RelayHop[], id: string): string {
  const hop = chain.find(h => h.doctrineId === id);
  return hop ? hop.result.resolutionClass : '';
}

function countPassing(chain: RelayHop[]): number {
  return chain.filter(h => h.result.doctrineTruthState === 'TRUE').length;
}

// ---------------------------------------------------------------------------
// At a Glance row-level Potential mapping (engine-owned, like-for-like)
// Maps resolutionClass → human-readable potential label
// ---------------------------------------------------------------------------
const POTENTIAL_LABEL_MAP: Record<string, string> = {
  // High potential (strong resolution classes)
  GREEN: 'High',
  PRECISE: 'High',
  GRAVITATIONAL: 'High',
  HIGH_INTEGRITY: 'High',
  HIGH_EFFICIENCY: 'High',
  SEAMLESS: 'High',
  ACTIVATION: 'High',
  POSITIVE: 'High',
  STRONG: 'High',
  // Moderate potential
  AMBER: 'Moderate',
  ACCEPTABLE: 'Moderate',
  MODERATE: 'Moderate',
  GROUNDED: 'Moderate',
  STABLE: 'Moderate',
  PARTIAL: 'Moderate',
  CONSIDERATION: 'Moderate',
  NEUTRAL: 'Moderate',
  MEDIUM: 'Moderate',
  // Low potential (weak resolution classes)
  RED: 'Low',
  LOW: 'Low',
  WEAK: 'Low',
  DEGRADED: 'Low',
  CONTESTED: 'Low',
  GENERIC: 'Low',
  FLAT: 'Low',
  INEFFICIENT: 'Low',
  INERT: 'Low',
  MISPOSITIONED: 'Low',
  PASSIVE: 'Low',
  ATTENTION: 'Low',
  FLATTENING: 'Low',
  IMBALANCED: 'Low',
  // Critical / blocked
  CRITICAL: 'Very Low',
  BLOCKED: 'Very Low',
  BROKEN: 'Very Low',
  FAILURE: 'Very Low',
  REJECTION_LIKELY: 'Very Low',
  FRICTION_DOMINANT: 'Very Low',
  COLLAPSE: 'Very Low',
  HIGH: 'Low',
};

// ---------------------------------------------------------------------------
// At a Glance row-level Truth mapping (engine-owned, like-for-like)
// Maps truthState → human-readable truth label (locked product language)
// ---------------------------------------------------------------------------
const TRUTH_LABEL_MAP: Record<string, string> = {
  TRUE: 'Your Truth',
  FALSE: 'The Truth',
  BLOCKED: 'Their Truth',
};

function derivePotentialLabel(resolutionClass: string): string {
  return POTENTIAL_LABEL_MAP[resolutionClass] ?? 'Unknown';
}

function deriveTruthLabel(truthState: string): string {
  return TRUTH_LABEL_MAP[truthState] ?? 'Unknown';
}

function makeSentenceField(pool: string[], poolKey: string, seed: string): SentenceField {
  const sentence = selectSentence(pool, seed);
  const index = pool.indexOf(sentence);
  return { sentence, poolKey, index, seed };
}

function selectHeroPool(chain: RelayHop[]): { pool: string[]; key: string } {
  const passing = countPassing(chain);
  const mciScore = getScore(chain, 'MCI');
  const mteScore = getScore(chain, 'MTE');
  const avgFriction = (getScore(chain, 'ILS') + getScore(chain, 'FVR')) / 2;

  // Unstable: MCI shows drift
  if (mciScore < 0) return { pool: HERO_UNSTABLE_POOL, key: 'HERO_UNSTABLE' };
  // Majority passing: 9+ of 12 doctrines TRUE
  if (passing >= 9) return { pool: HERO_MAJORITY_PASSING_POOL, key: 'HERO_MAJORITY_PASSING' };
  // Stable low friction: meaning transferred + low friction
  if (mteScore >= 0.60 && avgFriction < 0.40) return { pool: HERO_STABLE_LOW_FRICTION_POOL, key: 'HERO_STABLE_LOW_FRICTION' };
  // Stable high friction: meaning transferred but friction present
  if (mteScore >= 0.40 && avgFriction >= 0.40) return { pool: HERO_STABLE_HIGH_FRICTION_POOL, key: 'HERO_STABLE_HIGH_FRICTION' };
  // Default: stable mostly failing
  return { pool: HERO_STABLE_MOSTLY_FAILING_POOL, key: 'HERO_STABLE_MOSTLY_FAILING' };
}

function selectSpotOnPool(chain: RelayHop[]): { pool: string[]; key: string } {
  const ilsRG = chain.find(h => h.doctrineId === 'ILS')?.result.variables?.rg;
  const rtiScore = getScore(chain, 'RTI');
  const rpiSF = chain.find(h => h.doctrineId === 'RPI')?.result.variables?.SF;
  const ilsAA = chain.find(h => h.doctrineId === 'ILS')?.result.variables?.aa;
  const ilsGC = chain.find(h => h.doctrineId === 'ILS')?.result.variables?.gc;
  const ctsCC = chain.find(h => h.doctrineId === 'CTS')?.result.variables?.CC;

  // Low relevance gap = good personalization
  if (ilsRG && ilsRG.score < 0.30) return { pool: SPOT_ON_RELEVANCE_GAP_POOL, key: 'SPOT_ON_RELEVANCE_GAP' };
  // Clean ask
  if (ilsAA && ilsAA.score < 0.30) return { pool: SPOT_ON_ASK_AMBIGUITY_POOL, key: 'SPOT_ON_ASK_AMBIGUITY' };
  // Low self-focus
  if (rpiSF && rpiSF.score < 0.25) return { pool: SPOT_ON_SELF_FOCUS_DENSITY_POOL, key: 'SPOT_ON_SELF_FOCUS_DENSITY' };
  // Low genericity
  if (ilsGC && ilsGC.score < 0.30) return { pool: SPOT_ON_GENERICITY_POOL, key: 'SPOT_ON_GENERICITY' };
  // Good context continuity
  if (ctsCC && ctsCC.score >= 0.60) return { pool: SPOT_ON_CONTEXT_RESET_POOL, key: 'SPOT_ON_CONTEXT_RESET' };
  // Low extraction pressure
  if (rtiScore >= 0.60) return { pool: SPOT_ON_EXTRACTION_PRESSURE_POOL, key: 'SPOT_ON_EXTRACTION_PRESSURE' };
  // Default: relevance gap
  return { pool: SPOT_ON_RELEVANCE_GAP_POOL, key: 'SPOT_ON_RELEVANCE_GAP' };
}

function selectEffortCheckPool(chain: RelayHop[]): { pool: string[]; key: string } {
  const ilsVTF = chain.find(h => h.doctrineId === 'ILS')?.result.variables?.vtf;
  const ilsTO = chain.find(h => h.doctrineId === 'ILS')?.result.variables?.to;
  const ilsSD = chain.find(h => h.doctrineId === 'ILS')?.result.variables?.sd;
  const ctsCC = chain.find(h => h.doctrineId === 'CTS')?.result.variables?.CC;
  const ctsRM = chain.find(h => h.doctrineId === 'CTS')?.result.variables?.RM;
  const ogcScore = getScore(chain, 'OGC');
  const esgScore = getScore(chain, 'ESG');
  const rtiTruth = getTruth(chain, 'RTI');

  // RTI blocked = asking before earning
  if (rtiTruth === 'FALSE') return { pool: FRICTION_RTI_BLOCKED_POOL, key: 'FRICTION_RTI_BLOCKED' };
  // Value translation gap
  if (ilsVTF && ilsVTF.score > 0.50) return { pool: FRICTION_VALUE_TRANSLATION_POOL, key: 'FRICTION_VALUE_TRANSLATION' };
  // Timing obscurity
  if (ilsTO && ilsTO.score > 0.50) return { pool: FRICTION_TIMING_OBSCURITY_POOL, key: 'FRICTION_TIMING_OBSCURITY' };
  // Context omission
  if (ilsSD && ilsSD.score > 0.50) return { pool: FRICTION_CONTEXT_OMISSION_POOL, key: 'FRICTION_CONTEXT_OMISSION' };
  // Context carryover weak
  if (ctsCC && ctsCC.score < 0.40) return { pool: FRICTION_CONTEXT_CARRYOVER_POOL, key: 'FRICTION_CONTEXT_CARRYOVER' };
  // Relational memory weak
  if (ctsRM && ctsRM.score < 0.40) return { pool: FRICTION_RELATIONAL_MEMORY_POOL, key: 'FRICTION_RELATIONAL_MEMORY' };
  // Decision thread dropped
  if (ogcScore < 0.40) return { pool: FRICTION_DECISION_THREAD_POOL, key: 'FRICTION_DECISION_THREAD' };
  // Emotional precision off
  if (esgScore < 0.40) return { pool: FRICTION_EMOTIONAL_PRECISION_POOL, key: 'FRICTION_EMOTIONAL_PRECISION' };
  // Default
  return { pool: FRICTION_VALUE_TRANSLATION_POOL, key: 'FRICTION_VALUE_TRANSLATION' };
}

/**
 * Short-claimable word count threshold.
 * Messages at or below this word count are considered "short but claimable"
 * and receive proportionate worth-pool routing instead of the full-draft
 * severity stack. This prevents brief legitimate asks from being treated
 * as failed full drafts.
 */
const SHORT_CLAIMABLE_WORD_LIMIT = 15;

function selectWorthPool(chain: RelayHop[], wordCount: number): { pool: string[]; key: string } {
  const passing = countPassing(chain);
  const mteScore = getScore(chain, 'MTE');
  const avgFriction = (getScore(chain, 'ILS') + getScore(chain, 'FVR')) / 2;
  const ctsScore = getScore(chain, 'CTS');
  const rtiTruth = getTruth(chain, 'RTI');

  // All or nearly all passing
  if (passing >= 10) return { pool: WORTH_ALL_PASSING_POOL, key: 'WORTH_ALL_PASSING' };
  // Short-claimable: brief legitimate asks should not receive full-draft severity
  // when low passing is driven by brevity rather than message quality
  if (wordCount <= SHORT_CLAIMABLE_WORD_LIMIT && passing <= 3) return { pool: WORTH_SHORT_CLAIMABLE_POOL, key: 'WORTH_SHORT_CLAIMABLE' };
  // Asking before earning (only for non-short messages where RTI has enough signal)
  if (rtiTruth === 'FALSE') return { pool: WORTH_ASKING_BEFORE_EARNING_POOL, key: 'WORTH_ASKING_BEFORE_EARNING' };
  // Most not passing
  if (passing <= 3) return { pool: WORTH_ONE_PASSING_MOST_NOT_POOL, key: 'WORTH_ONE_PASSING_MOST_NOT' };
  // High friction + weak thread
  if (avgFriction >= 0.50 && ctsScore < 0.40) return { pool: WORTH_HIGH_FRICTION_WEAK_THREAD_POOL, key: 'WORTH_HIGH_FRICTION_WEAK_THREAD' };
  // Meaning held but high friction
  if (mteScore >= 0.40 && avgFriction >= 0.40) return { pool: WORTH_MEANING_HELD_HIGH_FRICTION_POOL, key: 'WORTH_MEANING_HELD_HIGH_FRICTION' };
  // Default
  return { pool: WORTH_MEANING_HELD_HIGH_FRICTION_POOL, key: 'WORTH_MEANING_HELD_HIGH_FRICTION' };
}

export function buildPresentationLayer(
  chain: RelayHop[],
  sourceInputHash: string,
  wordCount: number = Infinity,
): PresentationLayer {
  const seed = sourceInputHash;

  const hero = selectHeroPool(chain);
  const spot = selectSpotOnPool(chain);
  const effort = selectEffortCheckPool(chain);
  const worth = selectWorthPool(chain, wordCount);

  const rows: AtAGlanceRow[] = chain.map(hop => ({
    doctrineId: hop.doctrineId,
    band: hop.result.band,
    bandLabel: BAND_LABEL_MAP[hop.result.band] ?? hop.result.band,
    score: hop.result.scores.final,
    truthState: hop.result.doctrineTruthState,
    resolutionClass: hop.result.resolutionClass,
    potentialLabel: derivePotentialLabel(hop.result.resolutionClass),
    truthLabel: deriveTruthLabel(hop.result.doctrineTruthState),
  }));

  return {
    heroVerdict: makeSentenceField(hero.pool, hero.key, seed),
    spotOn: makeSentenceField(spot.pool, spot.key, seed),
    effortCheck: makeSentenceField(effort.pool, effort.key, seed),
    worthAdjusting: makeSentenceField(worth.pool, worth.key, seed),
    atAGlance: {
      opener: makeSentenceField(AT_A_GLANCE_OPENER_POOL, 'AT_A_GLANCE_OPENER', seed),
      rows,
    },
    zoom: {
      opener: makeSentenceField(ZOOM_IN_OPENER_POOL, 'ZOOM_IN_OPENER', seed),
      doctrineIntros: { ...ZOOM_IN_DOCTRINE_INTRO },
    },
  };
}
