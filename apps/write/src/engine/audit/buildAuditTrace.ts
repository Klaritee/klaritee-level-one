export function buildAuditTrace(input: { engineVersion: string; runId: string; timestamp: string; scores: Record<string, unknown>; reasonCodes: string[]; }) { return { ...input }; }
