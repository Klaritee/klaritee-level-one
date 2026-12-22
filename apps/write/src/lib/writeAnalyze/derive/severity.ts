import type { BandSeverity, RelayHop } from "../types";
import { BAND_SEVERITY_RANK } from "../constants";
import { normalizeBand } from "../canonicalize";

export const getWorstBandFromBands = (bands: string[]): BandSeverity => {
  let worst: BandSeverity = "UNKNOWN";
  let worstRank = BAND_SEVERITY_RANK[worst];

  for (const band of bands) {
    const normalized = normalizeBand(band);
    const rank = BAND_SEVERITY_RANK[normalized];
    if (rank > worstRank) {
      worst = normalized;
      worstRank = rank;
    }
  }

  return worst;
};

export const getWorstBandFromChain = (chain: RelayHop[]): BandSeverity => {
  return getWorstBandFromBands(chain.map((hop) => hop.result.band));
};
