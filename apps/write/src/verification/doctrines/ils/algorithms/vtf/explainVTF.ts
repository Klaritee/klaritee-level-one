import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainVTF=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Value Translation Failure score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
