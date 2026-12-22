import { buildESGBaton } from './buildESGBaton';

export type EsgToOGCBridge = {
  emotionalPrecisionState: number;
  situationalFitState: number;
  readerMirrorState: number;
  authenticityState: number;
  mismatchState: number;
  doctrineReasonCodeRefs: string[];
  resolutionClass: string;
};

export function buildOGCBridge(baton: ReturnType<typeof buildESGBaton>): EsgToOGCBridge {
  return {
    emotionalPrecisionState: baton.emotionalPrecisionState,
    situationalFitState: baton.situationalFitState,
    readerMirrorState: baton.readerMirrorState,
    authenticityState: baton.authenticityState,
    mismatchState: baton.mismatchState,
    doctrineReasonCodeRefs: baton.doctrineReasonCodeRefs,
    resolutionClass: baton.resolutionClass,
  };
}
