import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainCR=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Context Reset Indicator score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
