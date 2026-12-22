export function computeResonanceEcho(input: { ESG: number; RPI: number; MTE: number; }) { return Math.max(0, Math.min(1, (input.ESG * 0.35) + (input.RPI * 0.30) + (input.MTE * 0.35))); }
