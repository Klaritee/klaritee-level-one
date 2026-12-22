export const ILS_THRESHOLDS = {
  evidence: {
    strong: 0.3,
    weak: 0.6,
    severe: 0.8,
  },
  truth: {
    trueMax: 0.4,
    blockedMin: 0.8,
  },
  resolutionClass: {
    redMin: 0.7,
    amberMin: 0.4,
  },
} as const;
