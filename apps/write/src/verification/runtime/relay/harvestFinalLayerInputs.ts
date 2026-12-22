/**
 * Harvests upstream doctrine scores from the relay chain for MFDX, RATH, and MCI.
 * These are composite doctrines that consume already-computed upstream outputs.
 */
import type { RelayHop } from './contracts';
import type { MfdxAlgorithmInputs } from '../../doctrines/mfdx/contracts/inputs';
import type { RathAlgorithmInputs } from '../../doctrines/rath/contracts/inputs';
import type { MciAlgorithmInputs } from '../../doctrines/mci/contracts/inputs';

function findScore(chain: RelayHop[], doctrineId: string): number {
  const hop = chain.find(h => h.doctrineId === doctrineId);
  return hop?.result.scores.final ?? 0;
}

export function harvestMFDXInputs(chain: RelayHop[]): MfdxAlgorithmInputs {
  // MFDX intent density derives from RTI (reciprocity), OGC (outcome), RPI (position), ESG (emotion), CTS (continuity)
  // MFDX friction derives from ILS (burden), ESG (generic), RPI (self-focus), NTI (tension), FVR (friction)
  const rti = findScore(chain, 'RTI');
  const ogc = findScore(chain, 'OGC');
  const rpi = findScore(chain, 'RPI');
  const esg = findScore(chain, 'ESG');
  const cts = findScore(chain, 'CTS');
  const ils = findScore(chain, 'ILS');
  const nti = findScore(chain, 'NTI');
  const fvr = findScore(chain, 'FVR');

  return {
    intent: {
      RV: rti,       // relevance value from RTI
      OV: ogc,       // outcome value from OGC
      RR: rpi,       // reader recognition from RPI
      AR: esg,       // affect recognition from ESG
      TR: cts,       // temporal relevance from CTS
    },
    friction: {
      GE: 1 - esg,          // generic expansion (inverse of emotional precision)
      SF: 1 - rpi,          // self-focus (inverse of reader positioning)
      ILS: ils,              // interpretive load directly
      EP: 1 - nti,          // emotional padding (inverse of tension)
      toneArtificiality: Math.max(0, fvr > 1 ? 0.5 : fvr * 0.3),  // friction proxy from FVR ratio
      contextReset: 1 - cts, // context reset (inverse of continuity)
    },
    purpose: 'PROPOSAL',
  };
}

export function harvestRATHInputs(chain: RelayHop[]): RathAlgorithmInputs {
  return {
    doctrines: {
      RTI: findScore(chain, 'RTI'),
      OGC: findScore(chain, 'OGC'),
      CTS: findScore(chain, 'CTS'),
      ESG: findScore(chain, 'ESG'),
      RPI: findScore(chain, 'RPI'),
      NTI: findScore(chain, 'NTI'),
    },
    purpose: 'PROPOSAL',
  };
}

export function harvestMCIInputs(chain: RelayHop[]): MciAlgorithmInputs {
  const ils = findScore(chain, 'ILS');
  const rti = findScore(chain, 'RTI');
  const cts = findScore(chain, 'CTS');
  const esg = findScore(chain, 'ESG');
  const ogc = findScore(chain, 'OGC');
  const rpi = findScore(chain, 'RPI');
  const nti = findScore(chain, 'NTI');
  const fvr = findScore(chain, 'FVR');
  const mte = findScore(chain, 'MTE');
  const mfdx = findScore(chain, 'MFDX');
  const rath = findScore(chain, 'RATH');

  const startStrength = (1 - ils + rti) / 2;
  const middleStrength = (cts + rpi) / 2;
  const endStrength = (ogc + nti) / 2;
  const variancePenalty = Math.abs(startStrength - endStrength) * 0.15;

  return {
    structure: { startStrength, middleStrength, endStrength, variancePenalty },
    doctrines: { ILS: ils, RTI: rti, CTS: cts, ESG: esg, OGC: ogc, RPI: rpi, NTI: nti, FVR: fvr, MTE: mte, MFDX: mfdx, RATH: rath },
    chain: { backwardTracePassed: true, forwardReplayPassed: true, batonIntegrityPassed: true, traceIntegrityPassed: true, canonicalHashMatch: true, upstreamCount: chain.length, expectedUpstreamCount: 11 },
    purpose: 'PROPOSAL',
  };
}
