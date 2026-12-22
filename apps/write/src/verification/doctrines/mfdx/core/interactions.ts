export type MfdxInteraction = { construct: string; relationship: string; description: string; };
export const MFDX_INTERACTIONS: MfdxInteraction[] = [
  { construct: 'MTE', relationship: 'REINFORCES', description: 'MFDX decomposes what MTE measures globally.' },
  { construct: 'FVR', relationship: 'REINFORCES', description: 'Friction in FVR feeds meaning friction.' },
  { construct: 'RATH', relationship: 'PRIMARY_CONTRIBUTOR', description: 'Net transfer feeds activation threshold.' },
];
