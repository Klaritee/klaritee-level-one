import { getDoctrineLabel } from "../canonicalize";
import { sortRelayChainCanonically } from "./relay";
import type {
  AtAGlanceRow,
  BatonConsumption,
  DoctrineTruthState,
  RelayHop,
} from "../types";

export type AtAGlanceJoinedRow = AtAGlanceRow & {
  doctrineLabel: string;
  relayIndex: number | null;
  hop: RelayHop | null;
  doctrineTruthState: DoctrineTruthState | null;
  doctrineReasonCodes: string[];
  explanation: string | null;
  batonConsumption: BatonConsumption | null;
};

export const joinAtAGlanceRowsWithChain = (
  rows: AtAGlanceRow[],
  chain: RelayHop[],
): AtAGlanceJoinedRow[] => {
  const canonicalChain = sortRelayChainCanonically(chain);
  const indexByDoctrineId = new Map<string, number>();
  canonicalChain.forEach((hop, index) => indexByDoctrineId.set(hop.doctrineId, index));

  return rows.map((row) => {
    const hop = canonicalChain.find((entry) => entry.doctrineId === row.doctrineId) ?? null;
    return {
      ...row,
      doctrineLabel: getDoctrineLabel(row.doctrineId),
      relayIndex: indexByDoctrineId.get(row.doctrineId) ?? null,
      hop,
      doctrineTruthState: hop?.result.doctrineTruthState ?? null,
      doctrineReasonCodes: hop?.result.doctrineReasonCodes ?? [],
      explanation: hop?.result.explanation ?? null,
      batonConsumption: hop?.result.batonConsumption ?? null,
    };
  });
};
