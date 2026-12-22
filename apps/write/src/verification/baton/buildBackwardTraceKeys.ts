import type { DoctrineId } from '../core/doctrineIds';

export const buildBackwardTraceKeys = (runId: string, doctrineId: DoctrineId, variableIds: string[]): string[] =>
  variableIds
    .map((variableId) => `${runId}:${doctrineId}:${variableId}`)
    .sort((a, b) => a.localeCompare(b));
