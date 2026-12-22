import { doctrineExplanation } from '../explain/doctrineExplanation';
import { ILSAlgorithmOutput } from '../contracts/outputs';
import { DoctrineExplanationPacket } from '../contracts/explanationContracts';

export const buildExplanationPacket = (output: ILSAlgorithmOutput, band: DoctrineExplanationPacket['band']) => doctrineExplanation(output, band);
