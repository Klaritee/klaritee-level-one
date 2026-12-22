import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainAA=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Ask Ambiguity score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
