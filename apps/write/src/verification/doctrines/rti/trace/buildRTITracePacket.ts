import type { RTITracePacket, ReasonStepCondition } from '../contracts/traceContracts';
import type { RTIInputContract } from '../contracts/inputs';
import type { RTIAlgorithmOutput } from '../contracts/outputs';
import type { RTIDoctrinePacket } from '../contracts/packets';
import type { CTSBridge } from '../contracts/baton';
import { buildRTIVariableTrace } from './buildVariableTrace';
import { buildRTIDoctrineTrace } from './buildDoctrineTrace';
import { buildRTIReasonTrace } from './buildReasonTrace';
import { buildRTIBatonTrace } from './buildBatonTrace';

interface VariableSpec {
  key: string;
  id: string;
  formula: string;
  source: string;
  polarity: 'positive' | 'risk';
}

const VARIABLE_SPECS: VariableSpec[] = [
  { key: 'vba', id: 'VBA', formula: '0.35*coverage + 0.20*readerFit + 0.15*outcomeLinkage + 0.10*adjacency - penalties', source: 'computeVBA', polarity: 'positive' },
  { key: 'rr', id: 'RR', formula: '0.30*recognition + 0.20*roleAccuracy + 0.20*situational + 0.10*continuity - penalties', source: 'computeRR', polarity: 'positive' },
  { key: 'ap', id: 'AP', formula: '0.30*optionality + 0.20*softDirection + 0.20*readerControl - penalties', source: 'computeAP', polarity: 'positive' },
  { key: 'lfm', id: 'LFM', formula: '0.30*lowFriction + 0.20*boundedCommitment + 0.20*responseSimplicity - penalties', source: 'computeLFM', polarity: 'positive' },
  { key: 'ar', id: 'AR', formula: '0.30*justification + 0.20*proportionality + 0.20*sequence + 0.10*continuity - penalties', source: 'computeAR', polarity: 'positive' },
  { key: 'ad', id: 'AD', formula: '0.45*baseDensity + 0.35*valueCompensated/2 + 0.20*concentration', source: 'computeAD', polarity: 'risk' },
  { key: 'ep', id: 'EP', formula: 'demand(burden,time,attention,commitment,pressure,urgency,relational) - 0.40*valueSupport', source: 'computeEP', polarity: 'risk' },
  { key: 'of', id: 'OF', formula: '0.70*readerFraming - 0.20*promotionalPenalty - 0.10*mixedPenalty', source: 'computeOF', polarity: 'positive' },
  { key: 'pv', id: 'PV', formula: '0.35*visibility + 0.25*readerFit + 0.20*usability - penalties', source: 'computePV', polarity: 'positive' },
];

export function buildRTITracePacket(
  _input: RTIInputContract,
  variables: RTIAlgorithmOutput,
  doctrinePacket: RTIDoctrinePacket,
  ctsBridge: CTSBridge,
): RTITracePacket {
  const variableTraces: Record<string, ReturnType<typeof buildRTIVariableTrace>> = {};

  for (const spec of VARIABLE_SPECS) {
    const v = variables[spec.key as keyof RTIAlgorithmOutput];
    const conditions: ReasonStepCondition[] = v.reasons.map(r => ({
      reason: r,
      condition: `${spec.key} threshold`,
      fired: true,
    }));

    variableTraces[spec.key] = buildRTIVariableTrace(
      spec.id,
      v.score,
      v.intermediates,
      v.evidenceState,
      v.thresholdReadout,
      v.truthState,
      [...v.reasons],
      conditions,
      spec.formula,
      spec.source,
      spec.polarity,
    );
  }

  const doctrineTrace = buildRTIDoctrineTrace(variables, doctrinePacket);
  const reasonTrace = buildRTIReasonTrace(variables, doctrinePacket);
  const batonTrace = buildRTIBatonTrace(doctrinePacket.baton, ctsBridge);

  return { doctrineTrace, variableTraces, reasonTrace, batonTrace };
}
