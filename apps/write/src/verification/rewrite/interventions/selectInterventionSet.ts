import type { ConstructName, DraftAnalysis } from '../contracts/api';
import type { RewriteIntervention } from '../contracts/plans';
import { ilsRewriteCoupling } from '../coupling/ilsRewriteCoupling';
import { rtiRewriteCoupling } from '../coupling/rtiRewriteCoupling';
import { ctsRewriteCoupling } from '../coupling/ctsRewriteCoupling';
import { esgRewriteCoupling } from '../coupling/esgRewriteCoupling';
import { ogcRewriteCoupling } from '../coupling/ogcRewriteCoupling';
import { rpiRewriteCoupling } from '../coupling/rpiRewriteCoupling';
import { ntiRewriteCoupling } from '../coupling/ntiRewriteCoupling';

export function selectInterventionSet(domains: ConstructName[], analysis: DraftAnalysis): RewriteIntervention[] {
  const interventions: RewriteIntervention[] = [];
  for (const domain of domains) {
    const codes = analysis.scores[domain]?.reasonCodes ?? [];
    switch (domain) {
      case 'ILS': interventions.push(...ilsRewriteCoupling(codes)); break;
      case 'RTI': interventions.push(...rtiRewriteCoupling(codes)); break;
      case 'CTS': interventions.push(...ctsRewriteCoupling(codes)); break;
      case 'ESG': interventions.push(...esgRewriteCoupling(codes)); break;
      case 'OGC': interventions.push(...ogcRewriteCoupling(codes)); break;
      case 'RPI': interventions.push(...rpiRewriteCoupling(codes)); break;
      case 'NTI': interventions.push(...ntiRewriteCoupling(codes)); break;
    }
  }
  return interventions;
}
