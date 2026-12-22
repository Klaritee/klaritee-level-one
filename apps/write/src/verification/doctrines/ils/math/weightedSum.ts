export const weightedSum=(pairs:Array<{score:number;weight:number}>):number=>pairs.reduce((a,p)=>a+p.score*p.weight,0);
