import { runILSKernel } from '../../../../../src/verification/doctrines/ils/engine/runILSKernel';
import { sampleInput } from '../fixtures';
import { computeRG } from '../../../../../src/verification/doctrines/ils/algorithms/rg/computeRG';
import { computeVTF } from '../../../../../src/verification/doctrines/ils/algorithms/vtf/computeVTF';
import { computeIB } from '../../../../../src/verification/doctrines/ils/algorithms/ib/computeIB';

describe('variable trace content', () => {
  const input = sampleInput();
  const result = runILSKernel(input);
  const trace = result.tracePacket;

  describe('RG variable trace', () => {
    const rgTrace = trace.variableTraces.rg;
    const rgOut = computeRG(input.rg);

    it('has correct intermediates from compute function', () => {
      expect(rgTrace.computeStep.intermediates.anchor).toBeCloseTo(
        (input.rg.readerSpecificAnchorPresence + input.rg.situationalAnchorPresence + input.rg.priorContextCarryoverPresence + input.rg.openerRelevanceTimingScore) / 4,
        10,
      );
      expect(rgTrace.computeStep.intermediates.penalties).toBeCloseTo(
        (input.rg.genericOpenerPenalty + input.rg.roleOnlyTargetingPenalty + input.rg.categoryOnlyTargetingPenalty + input.rg.selfPositioningBeforeRelevancePenalty + input.rg.lateRelevancePenalty) / 5,
        10,
      );
    });

    it('postNormalize matches actual score', () => {
      expect(rgTrace.computeStep.postNormalize).toBe(rgOut.score);
    });

    it('evidence state matches classifier output', () => {
      expect(rgTrace.evidenceStep.result).toBe(rgOut.evidenceState);
    });

    it('truth state matches resolver output', () => {
      expect(rgTrace.truthStep.result).toBe(rgOut.truthState);
    });

    it('emitted reasons match variable packet', () => {
      expect(rgTrace.reasonStep.emittedReasons).toEqual([...rgOut.reasons]);
    });
  });

  describe('VTF variable trace', () => {
    const vtfTrace = trace.variableTraces.vtf;
    const vtfOut = computeVTF(input.vtf);

    it('has correct intermediates', () => {
      expect(vtfTrace.computeStep.intermediates.translation).toBeCloseTo(
        (input.vtf.featureToOutcomeTranslationPresence + input.vtf.proofToReaderFitTranslationPresence + input.vtf.outcomeVisibility) / 3,
        10,
      );
    });

    it('postNormalize matches actual score', () => {
      expect(vtfTrace.computeStep.postNormalize).toBe(vtfOut.score);
    });

    it('evidence state matches', () => {
      expect(vtfTrace.evidenceStep.result).toBe(vtfOut.evidenceState);
    });

    it('emitted reasons match', () => {
      expect(vtfTrace.reasonStep.emittedReasons).toEqual([...vtfOut.reasons]);
    });
  });

  describe('IB variable trace', () => {
    const ibTrace = trace.variableTraces.ib;
    const rgOut = computeRG(input.rg);
    const ibInput = {
      rgScore: rgOut.score,
      coScore: result.variables.co.score,
      aaScore: result.variables.aa.score,
      vtfScore: result.variables.vtf.score,
      toScore: result.variables.to.score,
      sdScore: result.variables.sd.score,
      gcScore: result.variables.gc.score,
      crScore: result.variables.cr.score,
      earlyZoneFailureConcentration: (rgOut.score + result.variables.aa.score) / 2,
      contradictionDensity: Math.max(rgOut.score, result.variables.co.score, result.variables.cr.score),
      missingTranslationBurden: result.variables.vtf.score,
      missingContextBurden: result.variables.co.score,
      structuralGhostIntensity: input.vtf.structuralGhostPenalty,
      categorySpecificityFraudIntensity: input.gc.roleAbstractionDensity,
      unresolvedActionBurden: result.variables.aa.score,
    };
    const ibOut = computeIB(ibInput);

    it('has correct intermediates', () => {
      expect(ibTrace.computeStep.intermediates.base).toBeCloseTo(
        (ibInput.rgScore + ibInput.coScore + ibInput.aaScore + ibInput.vtfScore + ibInput.toScore) / 5,
        10,
      );
      expect(ibTrace.computeStep.intermediates.supporting).toBeCloseTo(
        (ibInput.sdScore + ibInput.gcScore + ibInput.crScore) / 3,
        10,
      );
    });

    it('postNormalize matches actual score', () => {
      expect(ibTrace.computeStep.postNormalize).toBe(ibOut.score);
    });

    it('emitted reasons match', () => {
      expect(ibTrace.reasonStep.emittedReasons).toEqual([...ibOut.reasons]);
    });
  });
});
