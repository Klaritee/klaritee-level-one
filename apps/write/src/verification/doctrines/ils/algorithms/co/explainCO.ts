import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainCO=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Context Omission score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
