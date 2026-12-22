import type { CtsAlgorithmInputs } from '../contracts/inputs';
import { computeCC } from '../algorithms/cc/computeCC';
import { computeRM } from '../algorithms/rm/computeRM';
import { computeDTC } from '../algorithms/dtc/computeDTC';
import { computeTC } from '../algorithms/tc/computeTC';
import { computeCR } from '../algorithms/cr/computeCR';
import { computeGC } from '../algorithms/gc/computeGC';
import { computeSP } from '../algorithms/sp/computeSP';
import { computeCTT } from '../algorithms/ctt/computeCTT';
import { computeDCD } from '../algorithms/dcd/computeDCD';
import { computeCCP } from '../algorithms/ccp/computeCCP';
import { computeCRC } from '../algorithms/crc/computeCRC';
import { computeCRW } from '../algorithms/crw/computeCRW';
import { computeCH } from '../algorithms/ch/computeCH';
import { computeCSI } from '../algorithms/csi/computeCSI';
import { computeCDV } from '../algorithms/cdv/computeCDV';
import { computeSCM } from '../algorithms/scm/computeSCM';
import { computeCPS } from '../algorithms/cps/computeCPS';
import { computeCTD } from '../algorithms/ctd/computeCTD';
import { computeCGE } from '../algorithms/cge/computeCGE';
import { computeCTSBase } from '../rollup/computeCTSBase';
import { computeCTSFinal } from '../rollup/computeCTSFinal';

export function runCTSAlgorithm(inputs: CtsAlgorithmInputs) {
  const CC = computeCC(inputs.CC);
  const RM = computeRM(inputs.RM);
  const DTC = computeDTC(inputs.DTC);
  const TC = computeTC(inputs.TC);
  const CR = computeCR(inputs.CR);
  const GC = computeGC(inputs.GC);
  const SP = computeSP(inputs.SP);

  const CTT = computeCTT({
    CC: inputs.CTT?.CC ?? CC,
    RM: inputs.CTT?.RM ?? RM,
    DTC: inputs.CTT?.DTC ?? DTC,
    TC: inputs.CTT?.TC ?? TC,
  });

  const DCD = computeDCD({
    CC: inputs.DCD?.CC ?? CC,
    RM: inputs.DCD?.RM ?? RM,
    DTC: inputs.DCD?.DTC ?? DTC,
    TC: inputs.DCD?.TC ?? TC,
  });

  const CCP = computeCCP({
    ccDeficit: inputs.CCP?.ccDeficit ?? (1 - CC),
    rmDeficit: inputs.CCP?.rmDeficit ?? (1 - RM),
    dtcDeficit: inputs.CCP?.dtcDeficit ?? (1 - DTC),
    tcDeficit: inputs.CCP?.tcDeficit ?? (1 - TC),
    resetPersistence: inputs.CCP?.resetPersistence ?? CR,
    downstreamInstability: inputs.CCP?.downstreamInstability ?? (1 - SP),
  });

  const CRC = computeCRC({
    priorCTS: inputs.CRC?.priorCTS ?? 0.5,
    currentCTS: inputs.CRC?.currentCTS ?? 0.5,
    resetSeverity: inputs.CRC?.resetSeverity ?? CR,
  });

  const CRW = computeCRW({
    continuityRepairLatency: inputs.CRW?.continuityRepairLatency ?? 0,
    acceptableRepairWindow: inputs.CRW?.acceptableRepairWindow ?? 1,
  });

  const CH = computeCH({
    resetSignal: inputs.CH?.resetSignal ?? CR,
    persistenceFactor: inputs.CH?.persistenceFactor ?? CR,
  });

  const CSI = computeCSI({
    orderedContinuityTransitions: inputs.CSI?.orderedContinuityTransitions ?? 1,
    totalContinuityTransitions: inputs.CSI?.totalContinuityTransitions ?? 1,
  });

  const CDV = computeCDV({
    ctsStart: inputs.CDV?.ctsStart ?? 0.5,
    ctsEnd: inputs.CDV?.ctsEnd ?? 0.5,
    unitCount: inputs.CDV?.unitCount ?? 1,
  });

  const SCM = computeSCM({
    opening: inputs.SCM?.opening ?? CC,
    bridge: inputs.SCM?.bridge ?? CC,
    memory: inputs.SCM?.memory ?? RM,
    decision: inputs.SCM?.decision ?? DTC,
    close: inputs.SCM?.close ?? SP,
  });

  const CPS = computeCPS({
    retainedContinuitySignals: inputs.CPS?.retainedContinuitySignals ?? 1,
    originalContinuitySignals: inputs.CPS?.originalContinuitySignals ?? 1,
  });

  const CTD = computeCTD({
    preservedContinuity: inputs.CTD?.preservedContinuity ?? CC,
    introducedReset: inputs.CTD?.introducedReset ?? CR,
  });

  const CGE = computeCGE({
    deltaCTS: inputs.CGE?.deltaCTS ?? 0,
    editVolume: inputs.CGE?.editVolume ?? 1,
  });

  const ctsBase = computeCTSBase({ CC, RM, DTC, TC });
  const ctsFinal = computeCTSFinal(ctsBase, { CR, GC, SP });

  return {
    CC, RM, DTC, TC, CR, GC, SP,
    CTT, DCD, CCP, CRC, CRW, CH, CSI, CDV, SCM, CPS, CTD, CGE,
    ctsBase, ctsFinal,
  };
}
