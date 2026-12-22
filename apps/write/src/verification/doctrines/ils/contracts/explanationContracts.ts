import { ILSBand } from '../core/bands';

export interface DoctrineExplanationPacket {
  summary: string;
  behavioralInterpretation: string;
  guidance: string[];
  band: ILSBand;
}
