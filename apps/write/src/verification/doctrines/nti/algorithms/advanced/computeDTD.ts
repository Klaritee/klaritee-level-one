type NttShape = { presence: number; relevance: number; momentum: number; direction: number; structure: number; };
export function computeDTD(ntt: NttShape) { return Object.entries(ntt).sort((a, b) => a[1] - b[1])[0][0] as keyof NttShape; }
