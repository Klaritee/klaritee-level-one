type MttShape = { clarity: number; reciprocity: number; continuity: number; emotion: number; action: number; position: number; tension: number; efficiency: number; };
export function computeDMD(mtt: MttShape) { return Object.entries(mtt).sort((a, b) => a[1] - b[1])[0][0] as keyof MttShape; }
