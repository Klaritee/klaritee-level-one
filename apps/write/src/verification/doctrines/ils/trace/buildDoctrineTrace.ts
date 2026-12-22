import type { DoctrineTrace } from '../contracts/traceContracts';
import type { DoctrinePacket } from '../contracts/packets';
import type { ILSAlgorithmOutput } from '../contracts/outputs';
import { ILS_BASE_WEIGHTS, ILS_ADJUSTMENT_WEIGHTS } from '../core/constants';
import { ILS_THRESHOLDS } from '../contracts/thresholds';
import { ILS_REASON_CODES } from '../core/reasonCodes';

export function buildDoctrineTrace(
  variables: ILSAlgorithmOutput,
  doctrinePacket: DoctrinePacket,
): DoctrineTrace {
  const ilsBase = doctrinePacket.ilsBase;
  const ilsFinal = doctrinePacket.ilsFinal;
  const adjustmentMultiplier = doctrinePacket.adjustmentMultiplier;
  const rawProduct = ilsBase * adjustmentMultiplier;

  const rawSum =
    ILS_BASE_WEIGHTS.rg * variables.rg.score +
    ILS_BASE_WEIGHTS.co * variables.co.score +
    ILS_BASE_WEIGHTS.aa * variables.aa.score +
    ILS_BASE_WEIGHTS.vtf * variables.vtf.score +
    ILS_BASE_WEIGHTS.to * variables.to.score;

  return {
    ilsBaseStep: {
      inputs: {
        rg: variables.rg.score,
        co: variables.co.score,
        aa: variables.aa.score,
        vtf: variables.vtf.score,
        to: variables.to.score,
      },
      weights: { ...ILS_BASE_WEIGHTS },
      rawSum,
      ilsBase,
      source: 'computeILSBase',
    },
    ilsFinalStep: {
      ilsBase,
      adjustmentInputs: {
        sd: variables.sd.score,
        gc: variables.gc.score,
        cr: variables.cr.score,
      },
      adjustmentWeights: { ...ILS_ADJUSTMENT_WEIGHTS },
      adjustmentMultiplier,
      rawProduct,
      ilsFinal,
      source: 'computeILSFinal',
    },
    bandStep: {
      ilsFinal,
      bandId: doctrinePacket.band.id,
      bandMin: doctrinePacket.band.min,
      bandMax: doctrinePacket.band.max,
      source: 'classifyILSBand',
    },
    doctrineTruthStep: {
      ilsFinal,
      result: doctrinePacket.doctrineTruthState,
      appliedThresholds: {
        blockedMin: ILS_THRESHOLDS.truth.blockedMin,
        trueMax: ILS_THRESHOLDS.truth.trueMax,
      },
      source: 'computeDoctrineTruth',
    },
    resolutionClassStep: {
      ilsFinal,
      result: doctrinePacket.resolutionClass,
      appliedThresholds: {
        redMin: ILS_THRESHOLDS.resolutionClass.redMin,
        amberMin: ILS_THRESHOLDS.resolutionClass.amberMin,
      },
      source: 'computeResolutionClass',
    },
    doctrineReasonCodeStep: {
      variableReasonSources: Object.entries(variables).map(([key, v]) => ({
        variable: key.toUpperCase(),
        reasons: [...v.reasons],
      })),
      doctrineEscalations: [
        {
          reason: ILS_REASON_CODES.INTERPRETIVE_BURDEN_ELEVATED,
          condition: 'ilsFinal >= 0.6',
          fired: ilsFinal >= 0.6,
        },
        {
          reason: ILS_REASON_CODES.INTERPRETIVE_BURDEN_SEVERE,
          condition: 'ilsFinal >= 0.85',
          fired: ilsFinal >= 0.85,
        },
        {
          reason: ILS_REASON_CODES.NON_CLAIMABLE,
          condition: 'aa.score >= 0.8 && vtf.score >= 0.8',
          fired: variables.aa.score >= 0.8 && variables.vtf.score >= 0.8,
        },
        {
          reason: ILS_REASON_CODES.INSUFFICIENT_SCOPE,
          condition: "rg.evidenceState === 'CONFLICTING' || co.evidenceState === 'CONFLICTING'",
          fired: variables.rg.evidenceState === 'CONFLICTING' || variables.co.evidenceState === 'CONFLICTING',
        },
      ],
      finalCodes: [...doctrinePacket.doctrineReasonCodes],
      source: 'buildDoctrineReasonCodes',
    },
  };
}
