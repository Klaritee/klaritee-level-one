export type ConstructName = 'ILS' | 'RTI' | 'CTS' | 'ESG' | 'OGC' | 'RPI' | 'NTI' | 'FVR' | 'MTE' | 'MFDX' | 'RATH' | 'MCI';
export type DraftClass = 'micro' | 'short' | 'standard' | 'extended';
export type PurposeClass = 'intro' | 'follow_up' | 'nudge' | 'post_meeting' | 'proposal' | 'pricing' | 'resource_share' | 'reconnect';
export type RelationshipState = 'cold' | 'warm' | 'active' | 'established';
export type MessageTemperature = 'cool' | 'warm' | 'hot';
export type AskBurden = 'AB1' | 'AB2' | 'AB3' | 'AB4' | 'AB5';
export type ConstructScore = { score: number; band: string; confidence: number; reasonCodes: string[]; dominantAxis?: string; tensor?: Record<string, number>; };
export type DraftAnalysis = { meta: { engineVersion: string; runId: string; timestamp: string; }; classification: { draftClass: DraftClass; purposeClass: PurposeClass; relationshipState: RelationshipState; messageTemperature: MessageTemperature; askBurden: AskBurden; }; scores: Record<ConstructName, ConstructScore>; structuralMaps: Record<string, unknown>; sentenceScores: Array<{ index: number; text: string; constructScores: Partial<Record<ConstructName, number>>; }>; auditTrace?: Record<string, unknown>; };
