import type { ConstructName } from './api';
import type { InterventionType } from '../core/interventionTypes';
export type RewriteIntensity = 'low' | 'moderate' | 'high' | 'full_rebuild';
export type RewriteIntervention = { type: InterventionType; targetZone: string; purpose: string; reasonCode: string; };
export type TradeoffRisk = { constructGain: ConstructName; constructRisk: ConstructName; riskLevel: 'low' | 'moderate' | 'high'; };
export type RewritePlan = { primaryFailureDomain: ConstructName; primaryFailureAxis: string; secondaryDomains: ConstructName[]; sentenceTargets: number[]; rewriteIntensity: RewriteIntensity; preserveSignals: string[]; riskFlags: string[]; interventions: RewriteIntervention[]; preserve: string[]; tradeoffRisks: TradeoffRisk[]; expectedDeltas: Partial<Record<ConstructName, number>>; };
