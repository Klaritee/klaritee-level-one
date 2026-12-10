// lib/curvatureSeries.ts

/**
 * Single point on the curvature chart.
 *
 * position: optional 0–100 location along the message.
 * clarity / coherence / resonance: normalized 0–100 scores.
 * label: optional human-readable tag for debugging or future UI.
 */
export type CurvaturePoint = {
  position?: number;
  clarity: number;
  coherence: number;
  resonance: number;
  label?: string;
};
