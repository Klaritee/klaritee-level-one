export const buildReasoningPacket = () => ({
  formula: 'RTI_base = 0.30*VBA + 0.20*RR + 0.20*AP + 0.15*LFM + 0.15*AR',
  modifierFormula: 'RTI_final = RTI_base * (1 - 0.20*AD - 0.20*EP + 0.10*OF + 0.10*PV)',
});
