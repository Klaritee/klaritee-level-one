type RptShape = { role: number; context: number; authority: number; tone: number; suppression: number; };
export function computeDPD(rpt: RptShape) { return Object.entries(rpt).sort((a, b) => a[1] - b[1])[0][0] as keyof RptShape; }
