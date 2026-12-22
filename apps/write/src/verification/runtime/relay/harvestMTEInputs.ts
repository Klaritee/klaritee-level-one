/**
 * Harvests upstream doctrine scores from the relay chain to construct MTE inputs.
 * MTE is composite — it consumes already-computed doctrine outputs, not raw text.
 */
import type { RelayHop, NormalizedBaton } from './contracts';
import type { MteAlgorithmInputs } from '../../doctrines/mte/contracts/inputs';

function findScore(chain: RelayHop[], doctrineId: string): number {
  const hop = chain.find(h => h.doctrineId === doctrineId);
  return hop?.result.scores.final ?? 0;
}

export function harvestMTEInputs(chain: RelayHop[], batonLineage: NormalizedBaton[]): MteAlgorithmInputs {
  return {
    doctrines: {
      ils: findScore(chain, 'ILS'),
      rti: findScore(chain, 'RTI'),
      cts: findScore(chain, 'CTS'),
      esg: findScore(chain, 'ESG'),
      ogc: findScore(chain, 'OGC'),
      rpi: findScore(chain, 'RPI'),
      nti: findScore(chain, 'NTI'),
      fvr: findScore(chain, 'FVR'),
    },
    replay: {
      replayPassed: true,
      byteIdentical: true,
      canonicalHashMatch: true,
    },
    escrow: {
      batonIntegrityPassed: batonLineage.every(b => Object.keys(b.fields).length > 0),
      traceIntegrityPassed: chain.length >= 8,
      upstreamCount: chain.length,
      expectedUpstreamCount: 8,
    },
    purpose: 'PROPOSAL',
  };
}
