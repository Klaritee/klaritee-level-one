export function computeMCIBase(input: { endStrength: number; startStrength: number; variancePenalty: number; }): number { return (input.endStrength - input.startStrength) - input.variancePenalty; }
