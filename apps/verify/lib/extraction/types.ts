export type NamedClaim = {
  text: string;
  type: "MONEY" | "PERCENTAGE" | "DATE" | "AUTHORITY" | "ENTITY";
  value: string;
  verification: "EXTERNAL_VERIFIABLE" | "INTERNAL_ONLY" | "UNATTRIBUTED";
  sourceSignal?: string;
  location?: { sectionId?: number; paragraphId?: number; sentenceId?: number };
  spanText?: string;
};

export type DecisionPoint = {
  action: string;
  amount?: string | null;
  deadline?: string | null;
  sectionId?: number;
  sentenceText?: string;
};

export type InternalEvidenceClaim = {
  text: string;
  context?: string;
  artifactsRequired: string[];
  howToFix?: string;
  location?: { sectionId?: number };
};

export type MethodologyGap = {
  context: string;
  missingFields: string[];
  severity?: string;
};

export type DecisionSupportLink = {
  decisionPointIndex: number;
  decisionAction: string;
  decisionAmount: string | null;
  linkedClaims: Array<{ claimIndex: number; claimText: string; claimType: string; linkType: string }>;
  linkedReasonCodes: Array<{ code: string; severity: string; linkType: string }>;
  riskSummary: { totalLinkedClaims: number; unattributedClaims: number; highSeverityCodes: number; flagCount: number };
};
