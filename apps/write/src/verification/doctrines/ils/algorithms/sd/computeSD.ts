import { SDInputs } from '../../contracts/inputs';
import { VariableOutput } from '../../contracts/outputs';
import { ILS_REASON_CODES, ILSReasonCode } from '../../core/reasonCodes';
import { normalizeSD } from './normalizeSD';
import { classifySDEvidence } from './classifySDEvidence';
import { resolveSDTruth } from './resolveSDTruth';
import { explainSD } from './explainSD';
import { buildThresholdReadout } from '../shared';

export const computeSD = (i: SDInputs): VariableOutput => {
  const sender = (i.senderPronounWeight + i.senderNounWeight + i.earlyZoneSelfFocusWeight) / 3;
  const readerOffset = (i.readerPronounOffset + i.readerAnchorOffset) / 2;
  const score = normalizeSD(sender - readerOffset + 0.5);
  const evidenceState = classifySDEvidence(score);
  const truthState = resolveSDTruth(score);
  const reasons: ILSReasonCode[] = score >= 0.6 ? [ILS_REASON_CODES.SELF_FOCUS_DOMINANT] : [];
  const subcomponentReadout: Record<string, number> = {
    senderPronounWeight: i.senderPronounWeight,
    senderNounWeight: i.senderNounWeight,
    earlyZoneSelfFocusWeight: i.earlyZoneSelfFocusWeight,
    readerPronounOffset: i.readerPronounOffset,
    readerAnchorOffset: i.readerAnchorOffset,
  };
  const intermediates: Record<string, number> = { sender, readerOffset, preNormalize: sender - readerOffset + 0.5 };
  return { score, evidenceState, truthState, reasons, explanation: explainSD(score, evidenceState, truthState), subcomponentReadout, thresholdReadout: buildThresholdReadout(score), intermediates };
};
