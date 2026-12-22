export function buildExplanationPacket(args: { doctrineExplanation: string; improvementGuidance: string[]; actionShiftSummary: string; }) {
  return { doctrineExplanation: args.doctrineExplanation, improvementGuidance: args.improvementGuidance, actionShiftSummary: args.actionShiftSummary };
}
