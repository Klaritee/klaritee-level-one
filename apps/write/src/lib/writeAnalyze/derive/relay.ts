import { CANONICAL_DOCTRINE_ORDER } from "../types";
import type { BackwardTrace, BackwardTraceEntry, DoctrineId, RelayHop } from "../types";

export const getCanonicalDoctrineOrder = (): readonly DoctrineId[] =>
  CANONICAL_DOCTRINE_ORDER;

export const sortDoctrineIdsCanonically = (ids: string[]): string[] => {
  const rank = new Map<string, number>(
    CANONICAL_DOCTRINE_ORDER.map((id, index) => [id, index]),
  );

  return [...ids].sort((a, b) => {
    const ar = rank.get(a) ?? Number.MAX_SAFE_INTEGER;
    const br = rank.get(b) ?? Number.MAX_SAFE_INTEGER;
    return ar - br || a.localeCompare(b);
  });
};

export const sortRelayChainCanonically = (chain: RelayHop[]): RelayHop[] => {
  const rank = new Map<string, number>(
    CANONICAL_DOCTRINE_ORDER.map((id, index) => [id, index]),
  );

  return [...chain].sort((a, b) => {
    const ar = rank.get(a.doctrineId) ?? Number.MAX_SAFE_INTEGER;
    const br = rank.get(b.doctrineId) ?? Number.MAX_SAFE_INTEGER;
    return ar - br;
  });
};

export const getRelayHopByDoctrineId = (
  chain: RelayHop[],
  doctrineId: string,
): RelayHop | null => {
  return chain.find((hop) => hop.doctrineId === doctrineId) ?? null;
};

export const getBackwardTraceByDoctrineId = (
  trace: BackwardTrace,
  doctrineId: string,
): BackwardTraceEntry | null => {
  return trace.chain.find((entry) => entry.doctrineId === doctrineId) ?? null;
};

export const getPriorBatonSummary = (
  hop: RelayHop,
): { exists: boolean; doctrineId: string | null; resolutionClass: string | null } => {
  return {
    exists: hop.priorBaton !== null,
    doctrineId: hop.priorBaton?.doctrineId ?? null,
    resolutionClass: hop.priorBaton?.resolutionClass ?? null,
  };
};
