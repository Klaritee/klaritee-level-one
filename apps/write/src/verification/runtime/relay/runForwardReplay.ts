/**
 * Runs forward replay from reconstructed input through the full doctrine chain.
 * Uses the same extraction, kernel, and MTE composite pipeline as the original relay.
 */
import type { RelayHop, NormalizedBaton } from './contracts';
import { normalizeDoctrineOutput } from './normalizeDoctrineOutput';
import { normalizeBaton } from './normalizeBaton';
import { harvestMTEInputs } from './harvestMTEInputs';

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
import { harvestMFDXInputs, harvestRATHInputs, harvestMCIInputs } from './harvestFinalLayerInputs';
import { applyFindingFamilyAttributions } from './applyFindingFamilyAttributions';
import { applySentenceDetectorsToChain } from '../../../narrative/detectors';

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

export function runForwardReplay(sourceInput: string): { chain: RelayHop[]; batonLineage: NormalizedBaton[] } {
  const chain: RelayHop[] = [];
  const batonLineage: NormalizedBaton[] = [];
  let priorBaton: NormalizedBaton | null = null;

  for (const step of DOCTRINE_STEPS) {
    const extraction = step.extract(sourceInput);
    const raw = step.run(extraction.contract) as unknown as Record<string, unknown>;
    const result = normalizeDoctrineOutput(step.id, raw, step.consumption);
    const baton = normalizeBaton(step.id, raw);
    chain.push({ doctrineId: step.id, result, baton, priorBaton });
    batonLineage.push(baton);
    priorBaton = baton;
  }

  // MTE composite step — identical to executeChain
  const mteInputs = harvestMTEInputs(chain, batonLineage);
  const mteRaw = runMTEKernel(mteInputs) as unknown as Record<string, unknown>;
  const mteResult = normalizeDoctrineOutput('MTE', mteRaw, 'RELAY_BRIDGED');
  const mteBaton = normalizeBaton('MTE', mteRaw);
  chain.push({ doctrineId: 'MTE', result: mteResult, baton: mteBaton, priorBaton });
  batonLineage.push(mteBaton);
  priorBaton = mteBaton;

  // MFDX composite step
  const mfdxInputs = harvestMFDXInputs(chain);
  const mfdxRaw = runMFDXKernel(mfdxInputs) as unknown as Record<string, unknown>;
  const mfdxResult = normalizeDoctrineOutput('MFDX', mfdxRaw, 'RELAY_BRIDGED');
  const mfdxBaton = normalizeBaton('MFDX', mfdxRaw);
  chain.push({ doctrineId: 'MFDX', result: mfdxResult, baton: mfdxBaton, priorBaton });
  batonLineage.push(mfdxBaton);
  priorBaton = mfdxBaton;

  // RATH composite step
  const rathInputs = harvestRATHInputs(chain);
  const rathRaw = runRATHKernel(rathInputs) as unknown as Record<string, unknown>;
  const rathResult = normalizeDoctrineOutput('RATH', rathRaw, 'RELAY_BRIDGED');
  const rathBaton = normalizeBaton('RATH', rathRaw);
  chain.push({ doctrineId: 'RATH', result: rathResult, baton: rathBaton, priorBaton });
  batonLineage.push(rathBaton);
  priorBaton = rathBaton;

  // MCI composite step
  const mciInputs = harvestMCIInputs(chain);
  const mciRaw = runMCIKernel(mciInputs) as unknown as Record<string, unknown>;
  const mciResult = normalizeDoctrineOutput('MCI', mciRaw, 'RELAY_BRIDGED');
  const mciBaton = normalizeBaton('MCI', mciRaw);
  chain.push({ doctrineId: 'MCI', result: mciResult, baton: mciBaton, priorBaton });
  batonLineage.push(mciBaton);

  // Apply sentence-level detectors so replay matches the original chain.
  applySentenceDetectorsToChain({ chain, sourceInput });
  // Apply finding-family attributions so replay chain shape matches the
  // original chain under assertReplayEquivalence (same canonical JSON).
  applyFindingFamilyAttributions(chain, sourceInput);

  return { chain, batonLineage };
}
