import { RTIExplanationPacket } from '../contracts/explanationContracts';
import { RTIAlgorithmOutput, RTIBand } from '../contracts/outputs';
import { behavioralInterpretation } from './behavioralInterpretation';
import { improvementGuidance } from './improvementGuidance';
import { variableExplanation } from './variableExplanation';

export const doctrineExplanation = (output: RTIAlgorithmOutput, band: RTIBand): RTIExplanationPacket => ({
  summary: variableExplanation(output),
  behavioralInterpretation: behavioralInterpretation(band.label),
  guidance: improvementGuidance(output),
  band,
});
