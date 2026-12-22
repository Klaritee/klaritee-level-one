import { runILSEngine } from '../../../verification/doctrines/ils/engine/runILSEngine';
import { ILS_TEXT_FIXTURES, ADMIN_FIXTURE_INPUTS } from './fixtures';
import { extractILSInputFromText } from './textToILSInput';
import { ILS_BANDS } from '../../../verification/doctrines/ils/core/bands';
import { ILS_DOCTRINE_DEFINITION } from '../../../verification/doctrines/ils/core/doctrineDefinition';
import { ILS_FAILURE_MODES } from '../../../verification/doctrines/ils/core/failureModes';
import { ILS_UPWARD_DRIVERS } from '../../../verification/doctrines/ils/core/upwardDrivers';
import { ILS_DOWNWARD_DRIVERS } from '../../../verification/doctrines/ils/core/downwardDrivers';
import { ILS_SUBCOMPONENTS } from '../../../verification/doctrines/ils/core/subcomponents';
import { ILS_INTERACTIONS } from '../../../verification/doctrines/ils/core/interactions';
import { buildVariablePacket } from '../../../verification/doctrines/ils/packets/buildVariablePacket';

export const listILSLabFixtures = () => ILS_TEXT_FIXTURES.map(({ id, title, text, expectedPattern }) => ({ id, title, text, expectedPattern }));

const batonContribution = (variable: string, doctrinePacket: ReturnType<typeof runILSEngine>['doctrinePacket']) => {
  const b = doctrinePacket.baton;
  if (variable === 'RG') return `readerContextAnchorState=${b.readerContextAnchorState.toFixed(3)}`;
  if (variable === 'CO') return `carryoverExpectationState=${b.carryoverExpectationState.toFixed(3)}`;
  if (variable === 'TO') return `timingObscurityState=${b.timingObscurityState.toFixed(3)}`;
  if (variable === 'CR') return `contextResetState=${b.contextResetState.toFixed(3)}`;
  if (variable === 'IB') return `burdenSignal=${b.burdenSignal.toFixed(3)}`;
  return 'Indirect contribution via doctrine rollup and reason code graph.';
};

export const runILSLab = (payload: { text?: string; fixtureId?: string }) => {
  const textFromFixture = payload.fixtureId ? ILS_TEXT_FIXTURES.find((f) => f.id === payload.fixtureId)?.text : undefined;
  const userText = typeof payload.text === 'string' ? payload.text.trim() : '';
  const hasUserText = userText.length > 0;
  const selectedText = hasUserText ? userText : (textFromFixture ?? '').trim();
  if (!selectedText) throw new Error('Text input is required.');

  const extracted = extractILSInputFromText(selectedText);
  let input = extracted.contract;
  let usingFixtureInput = false;
  if (!hasUserText && payload.fixtureId) {
    const fixtureInput = ADMIN_FIXTURE_INPUTS[payload.fixtureId];
    if (fixtureInput) {
      input = fixtureInput;
      usingFixtureInput = true;
    }
  }

  const engine = runILSEngine(input);
  const packet = engine.doctrinePacket;
  const multiplier = packet.ilsBase === 0 ? 0 : packet.ilsFinal / packet.ilsBase;

  const fixtureSubcomponents: Record<string, Record<string, number>> = usingFixtureInput
    ? Object.fromEntries(Object.entries(input).map(([key, val]) => [key, val as Record<string, number>]))
    : {};

  const variables = Object.entries(packet.variables).map(([name, value]) => {
    const variable = name.toUpperCase();
    return {
      variable,
      ...value,
      packet: buildVariablePacket(variable, value),
      subcomponents: usingFixtureInput ? (fixtureSubcomponents[name] ?? null) : (extracted.trace.subcomponents[name] ?? null),
      thresholdsCrossed: {
        low: value.score >= 0.4,
        medium: value.score >= 0.6,
        high: value.score >= 0.75,
      },
      batonContribution: batonContribution(variable, packet),
      doctrineMapping: `${variable} -> ILS subcomponent domain`,
    };
  });

  return {
    inputPanel: {
      text: selectedText,
      fixtureId: payload.fixtureId,
      characterCount: extracted.trace.normalization.charCount,
      wordCount: extracted.trace.normalization.wordCount,
    },
    summary: {
      ilsFinal: packet.ilsFinal,
      ilsBase: packet.ilsBase,
      adjustmentMultiplier: Number(multiplier.toFixed(6)),
      band: packet.band,
      doctrineTruthState: packet.doctrineTruthState,
      resolutionClass: packet.resolutionClass,
      shortSummaryInterpretation: packet.explanation.behavioralInterpretation,
      topBurdenDrivers: variables
        .filter((v) => v.score >= 0.6)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3)
        .map((v) => ({ variable: v.variable, score: v.score })),
      suggestedImprovements: packet.explanation.guidance,
    },
    formulaPanel: {
      baseFormula: 'ILS_base = 0.25(RG) + 0.20(CO) + 0.20(AA) + 0.20(VTF) + 0.15(TO)',
      finalFormula: 'ILS_final = ILS_base × (1 + 0.15(SD) + 0.10(GC) + 0.10(CR))',
      liveValues: {
        RG: packet.variables.rg.score,
        CO: packet.variables.co.score,
        AA: packet.variables.aa.score,
        VTF: packet.variables.vtf.score,
        TO: packet.variables.to.score,
        SD: packet.variables.sd.score,
        GC: packet.variables.gc.score,
        CR: packet.variables.cr.score,
        IB: packet.variables.ib.score,
        ilsBase: packet.ilsBase,
        ilsFinal: packet.ilsFinal,
      },
    },
    variables,
    reasoningTrace: variables.map((v) => ({
      variable: v.variable,
      inputs: v.subcomponents,
      subscoreLogic: 'Deterministic weighted burden/anchor composition with clamp01 normalization.',
      normalizedScore: v.score,
      evidenceState: v.evidenceState,
      truthState: v.truthState,
      reasonCodePath: v.reasons,
      batonEffect: v.batonContribution,
    })),
    reasonCodePanel: packet.doctrineReasonCodes.map((code) => ({
      code,
      variable: variables.find((v) => v.reasons.includes(code))?.variable ?? 'DOCTRINE',
      whyTriggered: 'Threshold and/or penalty condition met in variable/doctrine rollup.',
      thresholdOrCondition: 'see variable thresholds and doctrine rollup reason aggregation',
      impactSummary: 'Increases interpretive burden and/or degrades resolution class.',
    })),
    doctrineMappingPanel: {
      Definition: ILS_DOCTRINE_DEFINITION.definition,
      Purpose: ILS_DOCTRINE_DEFINITION.purpose,
      Variables: Object.keys(ILS_SUBCOMPONENTS),
      Formula: ['ILS_base', 'ILS_final'],
      Subcomponents: ILS_SUBCOMPONENTS,
      InterpretationBands: ILS_BANDS,
      FailureModes: ILS_FAILURE_MODES,
      UpwardDrivers: ILS_UPWARD_DRIVERS,
      DownwardDrivers: ILS_DOWNWARD_DRIVERS,
      DeterministicExtractionLogic: 'Rule-based deterministic lexical extraction to canonical ILS input contract.',
      ReasonCodes: packet.doctrineReasonCodes,
      CanonicalPosition: ILS_DOCTRINE_DEFINITION.canonicalPosition,
      Interactions: ILS_INTERACTIONS,
    },
    batonPanel: {
      ...packet.baton,
      witnessDigestStatus: packet.baton.witnessDigest === null ? 'not yet populated' : 'available',
      reasoningDigestStatus: packet.baton.reasoningDigest === null ? 'not yet populated' : 'available',
      receiptDigestRefsStatus: packet.baton.receiptDigestRefs.length === 0 ? 'not yet populated' : 'available',
    },
    rawPackets: {
      variablePackets: variables.map((v) => v.packet),
      doctrinePacket: packet,
      batonPacket: packet.baton,
      explanationPacket: packet.explanation,
      reasoningPacket: packet.reasoning,
    },
    normalizationPanel: extracted.trace.normalization,
    receiptAuditPanel: {
      doctrineId: packet.doctrineId,
      doctrineVersion: packet.doctrineVersion,
      engineVersion: 'ils-engine-1.0.0',
      schemaVersion: 'p0-deterministic-v1',
      receiptStatus: 'not yet populated',
      hashStatus: 'unavailable',
      replayabilityStatus: 'deterministic for identical input payload',
      digestAvailability: 'witness/reasoning/receipt digests pending runtime source wiring',
    },
    engineStatusPanel: {
      engineLoaded: true,
      doctrineRunStatus: 'SUCCESS',
      invariantStatus: 'No invariant engine wired in this lab response path',
      packetValidity: true,
      batonValidity: true,
      receiptValidity: false,
    },
  };
};
