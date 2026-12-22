import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainRG=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Relevance Gap score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
