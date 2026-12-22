export type MteInteraction = { construct: 'ILS' | 'RTI' | 'CTS' | 'ESG' | 'OGC' | 'RPI' | 'NTI' | 'FVR' | 'MFDX' | 'RATH' | 'MCI'; relationship: 'INCREASES' | 'DECREASES' | 'WEAKENS' | 'REINFORCES' | 'PRIMARY_CONTRIBUTOR'; description: string; };
export const MTE_INTERACTIONS: MteInteraction[] = [
  { construct: 'ILS', relationship: 'WEAKENS', description: 'Meaning burden suppresses clarity and transfer survival.' },
  { construct: 'RTI', relationship: 'REINFORCES', description: 'Exchange legitimacy stabilizes meaning acceptance.' },
  { construct: 'CTS', relationship: 'REINFORCES', description: 'Continuity preserves state and interpretive momentum.' },
  { construct: 'ESG', relationship: 'REINFORCES', description: 'Emotional precision improves transfer fidelity.' },
  { construct: 'OGC', relationship: 'REINFORCES', description: 'Action pull helps meaning land and move forward.' },
  { construct: 'RPI', relationship: 'REINFORCES', description: 'Correct reader positioning reduces distortion.' },
  { construct: 'NTI', relationship: 'REINFORCES', description: 'Forward pressure helps meaning survive contact.' },
  { construct: 'FVR', relationship: 'WEAKENS', description: 'High friction-to-value degrades total system health.' },
  { construct: 'MFDX', relationship: 'PRIMARY_CONTRIBUTOR', description: 'MTE feeds net meaning transfer accounting downstream.' },
  { construct: 'RATH', relationship: 'PRIMARY_CONTRIBUTOR', description: 'Activation depends on meaning arriving intact.' },
  { construct: 'MCI', relationship: 'PRIMARY_CONTRIBUTOR', description: 'Curvature depends on meaningful survival across trajectory.' },
];
