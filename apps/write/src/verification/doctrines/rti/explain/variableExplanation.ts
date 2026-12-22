import { RTIAlgorithmOutput } from '../contracts/outputs';

export const variableExplanation = (output: RTIAlgorithmOutput): string =>
  Object.entries(output)
    .map(([name, value]) => `${name.toUpperCase()}:${value.score.toFixed(2)}(${value.evidenceState})`)
    .join(' | ');
