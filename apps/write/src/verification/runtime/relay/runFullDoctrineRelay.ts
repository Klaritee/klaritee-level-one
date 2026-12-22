/**
 * Unified multi-doctrine runtime relay.
 * Executes: ILS → RTI → CTS → ESG → OGC → RPI → NTI → FVR → MTE → MFDX → RATH → MCI in one pass.
 * MTE is composite: it harvests upstream doctrine scores from the chain, not from raw text.
 * Uses explicit authority files for backward trace, forward replay,
 * replay equivalence, baton integrity, trace integrity, and audit.
 */
import type { RelayResult, RelayHop, NormalizedBaton } from './contracts';
import { normalizeDoctrineOutput } from './normalizeDoctrineOutput';
import { normalizeBaton } from './normalizeBaton';
import { buildBackwardTrace } from './buildBackwardTrace';
import { buildForwardReplayInput } from './buildForwardReplayInput';
import { runForwardReplay } from './runForwardReplay';
import { assertReplayEquivalence } from './assertReplayEquivalence';
import { assertBatonIntegrity } from './assertBatonIntegrity';
import { assertTraceIntegrity } from './assertTraceIntegrity';
import { buildRelayAuditPacket } from './buildRelayAuditPacket';
import { buildRelayReceipt } from './buildRelayReceipt';
import { applyFindingFamilyAttributions } from './applyFindingFamilyAttributions';
import { applySentenceDetectorsToChain } from '../../../narrative/detectors';

import { extractILSInputFromText } from '../../../focus/admin/ils-lab/textToILSInput';
import { extractRTIInputFromText } from '../../../focus/admin/rti-lab/textToRTIInput';
import { extractCTSInputFromText } from '../../../focus/admin/cts-lab/textToCTSInput';
import { extractESGInputFromText } from '../../../focus/admin/esg-lab/textToESGInput';
import { extractOGCInputFromText } from '../../../focus/admin/ogc-lab/textToOGCInput';
import { extractRPIInputFromText } from '../../../focus/admin/rpi-lab/textToRPIInput';
import { extractNTIInputFromText } from '../../../focus/admin/nti-lab/textToNTIInput';
import { extractFVRInputFromText } from '../../../focus/admin/fvr-lab/textToFVRInput';

import { runILSKernel } from '../../doctrines/ils/engine/runILSKernel';
import { runRTIKernel } from '../../doctrines/rti/engine/runRTIKernel';
import { runCTSKernel } from '../../doctrines/cts/engine/runCTSKernel';
import { runESGKernel } from '../../doctrines/esg/engine/runESGKernel';
import { runOGCKernel } from '../../doctrines/ogc/engine/runOGCKernel';
import { runRPIKernel } from '../../doctrines/rpi/engine/runRPIKernel';
import { runNTIKernel } from '../../doctrines/nti/engine/runNTIKernel';
import { runFVRKernel } from '../../doctrines/fvr/engine/runFVRKernel';
import { runMTEKernel } from '../../doctrines/mte/engine/runMTEKernel';
import { runMFDXKernel } from '../../doctrines/mfdx/engine/runMFDXKernel';
import { runRATHKernel } from '../../doctrines/rath/engine/runRATHKernel';
import { runMCIKernel } from '../../doctrines/mci/engine/runMCIKernel';
import { harvestMTEInputs } from './harvestMTEInputs';
import { harvestMFDXInputs, harvestRATHInputs, harvestMCIInputs } from './harvestFinalLayerInputs';

type DoctrineStep = {
  id: 'ILS' | 'RTI' | 'CTS' | 'ESG' | 'OGC' | 'RPI' | 'NTI' | 'FVR';
  extract: (t: string) => { contract: unknown };
  run: (c: unknown) => unknown;
  consumption: 'NATIVE_RUNTIME' | 'RELAY_BRIDGED';
};

const DOCTRINE_STEPS: DoctrineStep[] = [
  { id: 'ILS', extract: extractILSInputFromText, run: (c) => runILSKernel(c as Parameters<typeof runILSKernel>[0]), consumption: 'NATIVE_RUNTIME' },
  { id: 'RTI', extract: extractRTIInputFromText, run: (c) => runRTIKernel(c as Parameters<typeof runRTIKernel>[0]), consumption: 'RELAY_BRIDGED' },
  { id: 'CTS', extract: extractCTSInputFromText, run: (c) => runCTSKernel(c as Parameters<typeof runCTSKernel>[0]), consumption: 'RELAY_BRIDGED' },
  { id: 'ESG', extract: extractESGInputFromText, run: (c) => runESGKernel(c as Parameters<typeof runESGKernel>[0]), consumption: 'RELAY_BRIDGED' },
  { id: 'OGC', extract: extractOGCInputFromText, run: (c) => runOGCKernel(c as Parameters<typeof runOGCKernel>[0]), consumption: 'RELAY_BRIDGED' },
  { id: 'RPI', extract: extractRPIInputFromText, run: (c) => runRPIKernel(c as Parameters<typeof runRPIKernel>[0]), consumption: 'RELAY_BRIDGED' },
  { id: 'NTI', extract: extractNTIInputFromText, run: (c) => runNTIKernel(c as Parameters<typeof runNTIKernel>[0]), consumption: 'RELAY_BRIDGED' },
  { id: 'FVR', extract: extractFVRInputFromText, run: (c) => runFVRKernel(c as Parameters<typeof runFVRKernel>[0]), consumption: 'RELAY_BRIDGED' },
];

export function executeChain(rawText: string): { chain: RelayHop[]; batonLineage: NormalizedBaton[] } {
  const chain: RelayHop[] = [];
  const batonLineage: NormalizedBaton[] = [];
  let priorBaton: NormalizedBaton | null = null;

  // Execute 8 text-extraction doctrines
  for (const step of DOCTRINE_STEPS) {
    const extraction = step.extract(rawText);
    const raw = step.run(extraction.contract) as unknown as Record<string, unknown>;
    const result = normalizeDoctrineOutput(step.id, raw, step.consumption);
    const baton = normalizeBaton(step.id, raw);
    chain.push({ doctrineId: step.id, result, baton, priorBaton });
    batonLineage.push(baton);
    priorBaton = baton;
  }

  // Execute MTE as composite step — harvests upstream doctrine scores from chain
  const mteInputs = harvestMTEInputs(chain, batonLineage);
  const mteRaw = runMTEKernel(mteInputs) as unknown as Record<string, unknown>;
  const mteResult = normalizeDoctrineOutput('MTE', mteRaw, 'RELAY_BRIDGED');
  const mteBaton = normalizeBaton('MTE', mteRaw);
  chain.push({ doctrineId: 'MTE', result: mteResult, baton: mteBaton, priorBaton });
  batonLineage.push(mteBaton);
  priorBaton = mteBaton;

  // Execute MFDX as composite step
  const mfdxInputs = harvestMFDXInputs(chain);
  const mfdxRaw = runMFDXKernel(mfdxInputs) as unknown as Record<string, unknown>;
  const mfdxResult = normalizeDoctrineOutput('MFDX', mfdxRaw, 'RELAY_BRIDGED');
  const mfdxBaton = normalizeBaton('MFDX', mfdxRaw);
  chain.push({ doctrineId: 'MFDX', result: mfdxResult, baton: mfdxBaton, priorBaton });
  batonLineage.push(mfdxBaton);
  priorBaton = mfdxBaton;

  // Execute RATH as composite step
  const rathInputs = harvestRATHInputs(chain);
  const rathRaw = runRATHKernel(rathInputs) as unknown as Record<string, unknown>;
  const rathResult = normalizeDoctrineOutput('RATH', rathRaw, 'RELAY_BRIDGED');
  const rathBaton = normalizeBaton('RATH', rathRaw);
  chain.push({ doctrineId: 'RATH', result: rathResult, baton: rathBaton, priorBaton });
  batonLineage.push(rathBaton);
  priorBaton = rathBaton;

  // Execute MCI as composite step
  const mciInputs = harvestMCIInputs(chain);
  const mciRaw = runMCIKernel(mciInputs) as unknown as Record<string, unknown>;
  const mciResult = normalizeDoctrineOutput('MCI', mciRaw, 'RELAY_BRIDGED');
  const mciBaton = normalizeBaton('MCI', mciRaw);
  chain.push({ doctrineId: 'MCI', result: mciResult, baton: mciBaton, priorBaton });
  batonLineage.push(mciBaton);

  return { chain, batonLineage };
}

export function runFullDoctrineRelay(rawText: string): RelayResult {
  const { chain, batonLineage } = executeChain(rawText);
  // Apply sentence-level detectors BEFORE attribution. Detectors write
  // per-sentence witnesses into hop.result.audit and upgrade variable
  // reasonCodes so the attribution pass can anchor one span per sentence.
  applySentenceDetectorsToChain({ chain, sourceInput: rawText });
  // Apply finding-family attributions BEFORE backward trace and receipts so
  // that canonicalChainHash covers the attribution data and replay comparison
  // sees the same chain shape on both sides (runForwardReplay applies the
  // identical attribution step internally).
  const attributionSummary = applyFindingFamilyAttributions(chain, rawText);
  const backwardTrace = buildBackwardTrace(chain, rawText);
  const replayInput = buildForwardReplayInput(backwardTrace);
  const replay = runForwardReplay(replayInput.sourceInput);
  const replayVerification = assertReplayEquivalence(chain, batonLineage, replay.chain, replay.batonLineage);
  const batonIntegrity = assertBatonIntegrity(chain, batonLineage);
  const traceIntegrity = assertTraceIntegrity(chain, backwardTrace);
  const audit = buildRelayAuditPacket(chain, batonLineage, backwardTrace, replayVerification, batonIntegrity, traceIntegrity);
  const receipt = buildRelayReceipt(rawText, chain, batonLineage, backwardTrace, replayVerification, batonIntegrity, traceIntegrity, attributionSummary);

  return { sourceInput: rawText, chain, batonLineage, backwardTrace, replayVerification, deterministic: replayVerification.passed, audit, receipt };
}
