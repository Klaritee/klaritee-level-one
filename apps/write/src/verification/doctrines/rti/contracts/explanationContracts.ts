import { RTIBand } from './outputs';

export interface RTIExplanationPacket {
  summary: string;
  behavioralInterpretation: string;
  guidance: string[];
  band: RTIBand;
}
