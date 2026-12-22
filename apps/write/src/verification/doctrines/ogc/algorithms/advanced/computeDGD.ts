type OgtShape = { outcome: number; timing: number; execution: number; consequence: number; path: number; };
export function computeDGD(ogt: OgtShape) { return Object.entries(ogt).sort((a, b) => a[1] - b[1])[0][0] as keyof OgtShape; }
