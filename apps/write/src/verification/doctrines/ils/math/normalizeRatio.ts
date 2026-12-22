import { clamp01 } from './clamp01';
export const normalizeRatio=(n:number,d:number):number=> d<=0?0:clamp01(n/d);
