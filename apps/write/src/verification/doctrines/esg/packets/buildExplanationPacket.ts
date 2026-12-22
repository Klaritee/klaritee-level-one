export function buildExplanationPacket(args: {
  doctrineExplanation: string;
  improvementGuidance: string[];
  emotionalShiftSummary: string;
}) {
  return {
    doctrineExplanation: args.doctrineExplanation,
    improvementGuidance: args.improvementGuidance,
    emotionalShiftSummary: args.emotionalShiftSummary,
  };
}
