export const buildReasoningPacket = () => ({
  formula: 'ILS_base = 0.25*RG + 0.20*CO + 0.20*AA + 0.20*VTF + 0.15*TO',
  adjustmentFormula: 'ILS_final = ILS_base * (1 + 0.15*SD + 0.10*GC + 0.10*CR)',
});
