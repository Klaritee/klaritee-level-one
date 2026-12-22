import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainTO=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Timing Obscurity score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
