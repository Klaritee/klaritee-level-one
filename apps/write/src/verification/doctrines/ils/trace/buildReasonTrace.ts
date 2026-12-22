import type { ReasonTrace, ReasonStepCondition } from '../contracts/traceContracts';
import type { ILSAlgorithmOutput } from '../contracts/outputs';
import type { DoctrinePacket } from '../contracts/packets';
import { ILS_REASON_CODES } from '../core/reasonCodes';

export function buildReasonTrace(
  variables: ILSAlgorithmOutput,
  doctrinePacket: DoctrinePacket,
  variableConditions: Record<string, ReasonStepCondition[]>,
): ReasonTrace {
  const ilsFinal = doctrinePacket.ilsFinal;

  const variableReasons = Object.entries(variables).map(([key, v]) => ({
    variableId: key.toUpperCase(),
    reasons: [...v.reasons],
    conditions: variableConditions[key] ?? [],
  }));

  const doctrineReasons = [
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
  ];

  return {
    variableReasons,
    doctrineReasons,
    finalDoctrineReasonCodes: [...doctrinePacket.doctrineReasonCodes],
  };
}
