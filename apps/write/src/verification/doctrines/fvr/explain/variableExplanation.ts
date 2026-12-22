import type { FvrVariableOutput } from '../contracts/outputs';
export function variableExplanation(variableId: FvrVariableOutput['variableId'], score: number): string {
  switch (variableId) {
    case 'TF': return `Time Friction score ${score.toFixed(2)} indicates how much time demand the message imposes.`;
    case 'CF': return `Cognitive Friction score ${score.toFixed(2)} indicates how much interpretation or thinking load is imposed.`;
    case 'EF': return `Execution Friction score ${score.toFixed(2)} indicates how much operational work is required.`;
    case 'RF': return `Relational Risk Friction score ${score.toFixed(2)} indicates the social or reputational risk of compliance.`;
    case 'DF': return `Decision Friction score ${score.toFixed(2)} indicates how hard it is to decide what to do.`;
    case 'IV': return `Informational Value score ${score.toFixed(2)} indicates how much useful information the message provides.`;
    case 'RV': return `Relevance Value score ${score.toFixed(2)} indicates how closely the message aligns to the reader's real needs.`;
    case 'OV': return `Outcome Value score ${score.toFixed(2)} indicates how clearly the message offers a meaningful outcome.`;
    case 'UV': return `Uncertainty Reduction Value score ${score.toFixed(2)} indicates how much ambiguity or doubt the message removes.`;
    default: return `${variableId} score ${score.toFixed(2)} has been computed as part of the cost-benefit doctrine layer.`;
  }
}
