import { DoctrineExplanationPacket } from '../contracts/explanationContracts';
import { ILSAlgorithmOutput } from '../contracts/outputs';
import { behavioralInterpretation } from './behavioralInterpretation';
import { improvementGuidance } from './improvementGuidance';
import { variableExplanation } from './variableExplanation';

export const doctrineExplanation = (output: ILSAlgorithmOutput, band: DoctrineExplanationPacket['band']): DoctrineExplanationPacket => ({
  summary: variableExplanation(output),
  behavioralInterpretation: behavioralInterpretation(band.label),
  guidance: improvementGuidance(output),
  band,
});
