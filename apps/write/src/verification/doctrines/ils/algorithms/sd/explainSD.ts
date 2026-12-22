import { EvidenceState } from '../../contracts/evidenceContracts';
import { TruthState } from '../../contracts/truthContracts';

export const explainSD=(score:number,evidenceState:EvidenceState,truthState:TruthState):string=>
  `Self-Focus Density score=${score.toFixed(3)} with evidence=${evidenceState} and truth=${truthState}.`;
