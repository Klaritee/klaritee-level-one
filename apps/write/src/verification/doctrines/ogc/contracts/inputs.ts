import type { OgcPurpose, OgcAskBurden, OgcEdgeType } from '../core/edgeTypes';

export type CoreSignalStrength = number;
export type CorePenaltyStrength = number;

export type OVInputs = { readerBenefitStatementPresence: CoreSignalStrength; resolutionVisibilityPresence: CoreSignalStrength; gainClarityPresence: CoreSignalStrength; outcomeSpecificityPresence: CoreSignalStrength; vagueOutcomePenalty: CorePenaltyStrength; detachedOutcomePenalty: CorePenaltyStrength; };
export type TRInputs = { temporalMarkerPresence: CoreSignalStrength; impliedTimingRelevancePresence: CoreSignalStrength; delayCostVisibility: CoreSignalStrength; actionNowLegitimacy: CoreSignalStrength; noTimingSignalPenalty: CorePenaltyStrength; artificialUrgencyPenalty: CorePenaltyStrength; };
export type DEInputs = { nextStepClarityPresence: CoreSignalStrength; actionInstructionSpecificity: CoreSignalStrength; executionUsability: CoreSignalStrength; decisionCompressionPresence: CoreSignalStrength; unclearActionPenalty: CorePenaltyStrength; cognitiveEffortPenalty: CorePenaltyStrength; };
export type CFInputs = { inactionCostPresence: CoreSignalStrength; actionBenefitPresence: CoreSignalStrength; consequenceSignalPresence: CoreSignalStrength; subtlePressureLegitimacy: CoreSignalStrength; noConsequencePenalty: CorePenaltyStrength; detachedConsequencePenalty: CorePenaltyStrength; };
export type PSInputs = { pathClarityPresence: CoreSignalStrength; pathBrevityPresence: CoreSignalStrength; lowStepCountPresence: CoreSignalStrength; frictionlessTransitionPresence: CoreSignalStrength; highEffortPenalty: CorePenaltyStrength; pathComplexityPenalty: CorePenaltyStrength; };
export type APInputs = { askSizeToValueFit: CoreSignalStrength; burdenMatchPresence: CoreSignalStrength; proportionalityLegitimacy: CoreSignalStrength; oversizedAskPenalty: CorePenaltyStrength; };
export type AMInputs = { motionCarryoverPresence: CoreSignalStrength; contextLinkedMovementPresence: CoreSignalStrength; activeMomentumPresence: CoreSignalStrength; inertResetPenalty: CorePenaltyStrength; };
export type OFInputs = { outcomeToSituationFit: CoreSignalStrength; readerNeedAlignment: CoreSignalStrength; contextSpecificBenefitFit: CoreSignalStrength; misfitPenalty: CorePenaltyStrength; };
export type OGTInputs = { OV: number; TR: number; DE: number; CF: number; PS: number; };
export type GCPInputs = { outcomeDeficit: number; timingDeficit: number; executionDeficit: number; consequenceDeficit: number; pathDeficit: number; };
export type GRCInputs = { ogcEarly: number; ogcLate: number; };
export type GHInputs = { weakOpeningMomentum: number; persistenceFactor: number; };
export type ACInputs = { ogcStart: number; ogcEnd: number; unitCount: number; };

export type OgcAlgorithmInputs = {
  OV: OVInputs; TR: TRInputs; DE: DEInputs; CF: CFInputs; PS: PSInputs; AP: APInputs; AM: AMInputs; OF: OFInputs;
  OGT?: Partial<OGTInputs>; GCP?: Partial<GCPInputs>; GRC?: Partial<GRCInputs>; GH?: Partial<GHInputs>; AC?: Partial<ACInputs>;
  purpose: OgcPurpose; askBurden: OgcAskBurden; edgeType?: OgcEdgeType;
};
