import type { DoctrineTrace } from '../contracts/traceContracts';
import type { RTIDoctrinePacket } from '../contracts/packets';
import type { RTIAlgorithmOutput } from '../contracts/outputs';
import { RTI_BASE_WEIGHTS, RTI_RISK_WEIGHTS, RTI_SUPPORT_WEIGHTS, RTI_THRESHOLDS } from '../core/constants';
import { RTI_REASON_CODES } from '../core/reasonCodes';

export function buildRTIDoctrineTrace(
  variables: RTIAlgorithmOutput,
  doctrinePacket: RTIDoctrinePacket,
): DoctrineTrace {
  const rawSum =
    RTI_BASE_WEIGHTS.VBA * variables.vba.score +
    RTI_BASE_WEIGHTS.RR * variables.rr.score +
    RTI_BASE_WEIGHTS.AP * variables.ap.score +
    RTI_BASE_WEIGHTS.LFM * variables.lfm.score +
    RTI_BASE_WEIGHTS.AR * variables.ar.score;

  return {
    rtiBaseStep: {
      inputs: {
        VBA: variables.vba.score,
        RR: variables.rr.score,
        AP: variables.ap.score,
        LFM: variables.lfm.score,
        AR: variables.ar.score,
      },
      weights: { ...RTI_BASE_WEIGHTS },
      rawSum,
      rtiBase: doctrinePacket.rtiBase,
      source: 'computeRTIBase',
    },
    rtiFinalStep: {
      rtiBase: doctrinePacket.rtiBase,
      riskInputs: { AD: variables.ad.score, EP: variables.ep.score },
      supportInputs: { OF: variables.of.score, PV: variables.pv.score },
      riskModifier: doctrinePacket.riskModifier,
      supportModifier: doctrinePacket.supportModifier,
      rtiFinal: doctrinePacket.rtiFinal,
      source: 'computeRTIFinal',
    },
    bandStep: {
      rtiFinal: doctrinePacket.rtiFinal,
      bandId: doctrinePacket.band.id,
      bandMin: doctrinePacket.band.min,
      bandMax: doctrinePacket.band.max,
      source: 'classifyRTIBand',
    },
    doctrineTruthStep: {
      rtiFinal: doctrinePacket.rtiFinal,
      result: doctrinePacket.doctrineTruthState,
      appliedThresholds: {
        blockedBelow: 1 - RTI_THRESHOLDS.truth.blockedMin,
        trueAbove: 1 - RTI_THRESHOLDS.truth.trueMax,
      },
      source: 'computeRTIDoctrineTruth',
    },
    resolutionClassStep: {
      rtiFinal: doctrinePacket.rtiFinal,
      result: doctrinePacket.resolutionClass,
      appliedThresholds: { ...RTI_THRESHOLDS.resolutionClass },
      source: 'computeRTIResolutionClass',
    },
    doctrineReasonCodeStep: {
      variableReasonSources: Object.entries(variables).map(([key, v]) => ({
        variable: key.toUpperCase(),
        reasons: [...v.reasons],
      })),
      doctrineEscalations: [
        {
          reason: RTI_REASON_CODES.EXTRACTIVE_EXCHANGE,
          condition: 'rtiFinal <= 0.20',
          fired: doctrinePacket.rtiFinal <= 0.20,
        },
        {
          reason: RTI_REASON_CODES.NON_CLAIMABLE,
          condition: 'rtiFinal <= 0.10 && ep.score >= 0.70 && ad.score >= 0.60',
          fired: doctrinePacket.rtiFinal <= 0.10 && variables.ep.score >= 0.70 && variables.ad.score >= 0.60,
        },
        {
          reason: RTI_REASON_CODES.COERCION_DETECTED,
          condition: 'ap.score < 0.15 && ep.score >= 0.70',
          fired: variables.ap.score < 0.15 && variables.ep.score >= 0.70,
        },
        {
          reason: RTI_REASON_CODES.INSUFFICIENT_SCOPE,
          condition: 'vba.score < 0.10 && rr.score < 0.10 && ar.score < 0.10',
          fired: variables.vba.score < 0.10 && variables.rr.score < 0.10 && variables.ar.score < 0.10,
        },
      ],
      finalCodes: [...doctrinePacket.doctrineReasonCodes],
      source: 'buildRTIDoctrineReasonCodes',
    },
  };
}
