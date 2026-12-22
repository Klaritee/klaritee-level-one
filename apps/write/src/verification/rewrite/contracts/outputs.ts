import type { DraftAnalysis, ConstructName } from './api';
import type { RewritePlan } from './plans';
export type RewriteDeltaSummary = { primaryGains: ConstructName[]; primaryRisks: ConstructName[]; preservationScore: number; classification: 'valid_improvement' | 'cosmetic_improvement' | 'unstable_improvement' | 'regression' | 'structural_recovery'; };
export type RewriteResponse = { meta: { engineVersion: string; runId: string; }; original: { text: string; scores: DraftAnalysis['scores']; }; rewrite: { text: string; scores: DraftAnalysis['scores']; }; plan: RewritePlan; delta: Partial<Record<ConstructName, number>>; explanations: { whatChanged: string[]; whyItWorked: string[]; whatRemains: string[]; }; deltaSummary: RewriteDeltaSummary; };
