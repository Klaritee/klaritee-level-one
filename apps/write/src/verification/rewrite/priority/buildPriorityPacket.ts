import type { ConstructName } from '../contracts/api';
export type PriorityPacket = { rankedDomains: ConstructName[]; primaryDomain: ConstructName; tier: number; };
export function buildPriorityPacket(rankedDomains: ConstructName[]): PriorityPacket { return { rankedDomains, primaryDomain: rankedDomains[0] ?? 'ILS', tier: 1 }; }
