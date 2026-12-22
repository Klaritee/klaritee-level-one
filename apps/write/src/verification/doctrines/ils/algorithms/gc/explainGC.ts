import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainGC=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Genericity Coefficient score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
