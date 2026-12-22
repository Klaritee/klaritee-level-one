import type { ReasonTrace } from '../contracts/traceContracts';
import type { RTIAlgorithmOutput } from '../contracts/outputs';
import type { RTIDoctrinePacket } from '../contracts/packets';
import { RTI_REASON_CODES } from '../core/reasonCodes';

export function buildRTIReasonTrace(
  variables: RTIAlgorithmOutput,
  doctrinePacket: RTIDoctrinePacket,
): ReasonTrace {
  const rtiFinal = doctrinePacket.rtiFinal;

  const variableReasons = Object.entries(variables).map(([key, v]) => ({
    variableId: key.toUpperCase(),
    reasons: [...v.reasons],
    conditions: v.reasons.map((r: string) => ({ reason: r, condition: `${key} threshold`, fired: true })),
  }));

  const doctrineReasons = [
    { reason: RTI_REASON_CODES.EXTRACTIVE_EXCHANGE, condition: 'rtiFinal <= 0.20', fired: rtiFinal <= 0.20 },
    { reason: RTI_REASON_CODES.NON_CLAIMABLE, condition: 'rtiFinal <= 0.10 && ep >= 0.70 && ad >= 0.60', fired: rtiFinal <= 0.10 && variables.ep.score >= 0.70 && variables.ad.score >= 0.60 },
    { reason: RTI_REASON_CODES.COERCION_DETECTED, condition: 'ap < 0.15 && ep >= 0.70', fired: variables.ap.score < 0.15 && variables.ep.score >= 0.70 },
    { reason: RTI_REASON_CODES.INSUFFICIENT_SCOPE, condition: 'vba < 0.10 && rr < 0.10 && ar < 0.10', fired: variables.vba.score < 0.10 && variables.rr.score < 0.10 && variables.ar.score < 0.10 },
  ];

  return {
    variableReasons,
    doctrineReasons,
    finalDoctrineReasonCodes: [...doctrinePacket.doctrineReasonCodes],
  };
}
