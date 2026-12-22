import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainIB=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Interpretive Burden score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
