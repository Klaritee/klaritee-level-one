import { createTapCategoryId } from './engine/tapFingerprint.js';
import type { TapPrimitive } from './types.js';

const TAP_CATEGORY_TO_PRIMITIVE_IDS: Record<string, string[]> = {
  'Affiliate License-Licensee': ['TAP_PRIM_AFFILIATE_LICENSE'],
  'Affiliate License-Licensor': ['TAP_PRIM_AFFILIATE_LICENSE'],
  'Anti-Assignment': ['TAP_PRIM_ASSIGNMENT'],
  'Audit Rights': ['TAP_PRIM_AUDIT_RIGHTS'],
  'Cap On Liability': ['TAP_PRIM_CAP_ON_LIABILITY', 'TAP_PRIM_LIMITATION_OF_LIABILITY'],
  'Change Of Control': ['TAP_PRIM_CHANGE_OF_CONTROL'],
  'Covenant Not To Sue': ['TAP_PRIM_COVENANT_NOT_TO_SUE'],
  'Exclusivity': ['TAP_PRIM_EXCLUSIVITY'],
  'Expiration Date': ['TAP_PRIM_TERMINATION'],
  'Governing Law': ['TAP_PRIM_GOVERNING_LAW'],
  'IP Ownership Assignment': ['TAP_PRIM_IP_OWNERSHIP'],
  'Insurance': ['TAP_PRIM_INSURANCE'],
  'License Grant': ['TAP_PRIM_LICENSE_GRANT'],
  'Liquidated Damages': ['TAP_PRIM_LIQUIDATED_DAMAGES'],
  'Most Favored Nation': ['TAP_PRIM_MFN', 'TAP_PRIM_MOST_FAVORED_NATION'],
  'No-Solicit Of Customers': ['TAP_PRIM_NON_SOLICIT'],
  'No-Solicit Of Employees': ['TAP_PRIM_NON_SOLICIT'],
  'Non-Compete': ['TAP_PRIM_NON_COMPETE'],
  'Non-Disparagement': ['TAP_PRIM_NON_DISPARAGEMENT'],
  'Post-Termination Services': ['TAP_PRIM_POST_TERMINATION_SERVICES'],
  'Renewal Term': ['TAP_PRIM_RENEWAL'],
  'Revenue/Profit Sharing': ['TAP_PRIM_REVENUE_PROFIT_SHARING'],
  'Rofr/Rofo/Rofn': ['TAP_PRIM_ROFR_ROFO_ROFN'],
  'Source Code Escrow': ['TAP_PRIM_SOURCE_CODE_ESCROW'],
  'Termination For Convenience': ['TAP_PRIM_TERMINATION'],
  'Uncapped Liability': ['TAP_PRIM_UNCAPPED_LIABILITY', 'TAP_PRIM_LIMITATION_OF_LIABILITY'],
  'Warranty Duration': ['TAP_PRIM_WARRANTY']
};

function primitive(
  primitiveId: string,
  name: string,
  legalFunction: string,
  mappedCategoryNames: string[],
  riskDimensions: string[],
  requiredAnchors: string[],
  optionalAnchors: string[] = [],
  exclusionAnchors: string[] = []
): TapPrimitive {
  return {
    primitiveId,
    name,
    legalFunction,
    requiredAnchors: [...requiredAnchors].sort(),
    optionalAnchors: [...optionalAnchors].sort(),
    exclusionAnchors: [...exclusionAnchors].sort(),
    riskDimensions: [...riskDimensions].sort(),
    mappedTapCategoryIds: mappedCategoryNames.map(createTapCategoryId).sort(),
    deterministic: true
  };
}

export const TAP_PRIMITIVES: TapPrimitive[] = [
  primitive('TAP_PRIM_AFFILIATE_LICENSE', 'Affiliate License', 'Identifies license rights extended to or from affiliates.', ['Affiliate License-Licensee', 'Affiliate License-Licensor'], ['scope', 'affiliate-access'], ['affiliate', 'license']),
  primitive('TAP_PRIM_AI_TRAINING_RIGHTS', 'AI Training Rights', 'Identifies contractual permission to use content, data, or outputs for AI training.', [], ['data-use', 'ai-training'], ['training', 'model'], ['artificial intelligence', 'machine learning'], ['no training']),
  primitive('TAP_PRIM_ASSIGNMENT', 'Assignment', 'Identifies restrictions or permissions for assignment of contractual rights or obligations.', ['Anti-Assignment'], ['transferability', 'consent'], ['assign', 'assignment'], ['consent', 'successor']),
  primitive('TAP_PRIM_AUDIT_RIGHTS', 'Audit Rights', 'Identifies audit, inspection, or records-access rights.', ['Audit Rights'], ['oversight', 'records-access'], ['audit'], ['inspect', 'records']),
  primitive('TAP_PRIM_CAP_ON_LIABILITY', 'Cap On Liability', 'Identifies monetary or formula-based caps on liability.', ['Cap On Liability'], ['liability-cap', 'damages'], ['cap', 'liability'], ['aggregate', 'maximum']),
  primitive('TAP_PRIM_CHANGE_OF_CONTROL', 'Change Of Control', 'Identifies rights or consequences triggered by a change in control.', ['Change Of Control'], ['corporate-control', 'termination'], ['change of control'], ['merger', 'acquisition']),
  primitive('TAP_PRIM_CONFIDENTIALITY', 'Confidentiality', 'Identifies obligations to protect confidential information.', [], ['confidential-information', 'disclosure'], ['confidential'], ['disclose', 'protect']),
  primitive('TAP_PRIM_COVENANT_NOT_TO_SUE', 'Covenant Not To Sue', 'Identifies promises not to assert claims or sue.', ['Covenant Not To Sue'], ['claims', 'enforcement'], ['covenant not to sue'], ['assert', 'claim']),
  primitive('TAP_PRIM_CUSTOMER_RELIANCE_INDEMNITY', 'Customer Reliance Indemnity', 'Identifies indemnity tied to customer reliance or customer claims.', [], ['indemnity', 'customer-claims'], ['indemnify', 'customer'], ['reliance', 'claim']),
  primitive('TAP_PRIM_DISPUTE_RESOLUTION', 'Dispute Resolution', 'Identifies forum, arbitration, mediation, or litigation process terms.', [], ['forum', 'process'], ['dispute'], ['arbitration', 'mediation', 'venue']),
  primitive('TAP_PRIM_EXCLUSIVITY', 'Exclusivity', 'Identifies exclusive dealing or exclusive rights obligations.', ['Exclusivity'], ['market-restriction', 'competition'], ['exclusive'], ['sole', 'only']),
  primitive('TAP_PRIM_GOVERNING_LAW', 'Governing Law', 'Identifies the law governing the agreement.', ['Governing Law'], ['choice-of-law'], ['governing law'], ['laws of']),
  primitive('TAP_PRIM_INDEMNIFICATION', 'Indemnification', 'Identifies obligations to indemnify, defend, or hold harmless.', [], ['third-party-claims', 'loss-allocation'], ['indemnify'], ['defend', 'hold harmless']),
  primitive('TAP_PRIM_INSURANCE', 'Insurance', 'Identifies required insurance coverage obligations.', ['Insurance'], ['coverage', 'risk-transfer'], ['insurance'], ['coverage', 'policy']),
  primitive('TAP_PRIM_IP_OWNERSHIP', 'IP Ownership', 'Identifies ownership or assignment of intellectual property rights.', ['IP Ownership Assignment'], ['ip-rights', 'ownership'], ['intellectual property', 'ownership'], ['assign', 'work product']),
  primitive('TAP_PRIM_LICENSE_GRANT', 'License Grant', 'Identifies grants of license rights.', ['License Grant'], ['license-scope', 'ip-rights'], ['license'], ['grant', 'right to use']),
  primitive('TAP_PRIM_LIMITATION_OF_LIABILITY', 'Limitation Of Liability', 'Identifies clauses limiting or excluding liability.', ['Cap On Liability', 'Uncapped Liability'], ['liability', 'damages'], ['liability'], ['cap', 'exclude', 'limit']),
  primitive('TAP_PRIM_LIQUIDATED_DAMAGES', 'Liquidated Damages', 'Identifies fixed or pre-agreed damages provisions.', ['Liquidated Damages'], ['damages', 'remedies'], ['liquidated damages'], ['penalty', 'amount']),
  primitive('TAP_PRIM_MFN', 'MFN', 'Identifies most-favored-nation pricing or treatment rights.', ['Most Favored Nation'], ['pricing', 'parity'], ['most favored'], ['favorable', 'mfn']),
  primitive('TAP_PRIM_MOST_FAVORED_NATION', 'Most Favored Nation', 'Identifies most-favored-nation pricing or treatment rights.', ['Most Favored Nation'], ['pricing', 'parity'], ['most favored'], ['favorable', 'mfn']),
  primitive('TAP_PRIM_NON_COMPETE', 'Non-Compete', 'Identifies restrictions on competitive activity.', ['Non-Compete'], ['competition', 'market-restriction'], ['compete'], ['competitive']),
  primitive('TAP_PRIM_NON_DISPARAGEMENT', 'Non-Disparagement', 'Identifies restrictions on disparaging statements.', ['Non-Disparagement'], ['speech-restriction', 'reputation'], ['disparage'], ['negative statement']),
  primitive('TAP_PRIM_NON_SOLICIT', 'Non-Solicit', 'Identifies restrictions on soliciting customers, employees, or business partners.', ['No-Solicit Of Customers', 'No-Solicit Of Employees'], ['competition', 'relationship-restriction'], ['solicit'], ['customer', 'employee']),
  primitive('TAP_PRIM_NOTICE', 'Notice', 'Identifies notice procedures, timing, or delivery requirements.', [], ['communications', 'procedure'], ['notice'], ['deliver', 'written']),
  primitive('TAP_PRIM_POST_TERMINATION_SERVICES', 'Post-Termination Services', 'Identifies service obligations after termination or expiration.', ['Post-Termination Services'], ['transition', 'termination'], ['post-termination'], ['transition services']),
  primitive('TAP_PRIM_RENEWAL', 'Renewal', 'Identifies renewal terms or renewal mechanics.', ['Renewal Term'], ['term-extension', 'notice'], ['renew'], ['extension', 'renewal term']),
  primitive('TAP_PRIM_REVENUE_PROFIT_SHARING', 'Revenue/Profit Sharing', 'Identifies revenue-share or profit-share economics.', ['Revenue/Profit Sharing'], ['economics', 'payment'], ['revenue', 'profit'], ['share', 'sharing']),
  primitive('TAP_PRIM_ROFR_ROFO_ROFN', 'ROFR/ROFO/ROFN', 'Identifies rights of first refusal, offer, or negotiation.', ['Rofr/Rofo/Rofn'], ['transaction-rights', 'preemptive-rights'], ['right of first'], ['refusal', 'offer', 'negotiation']),
  primitive('TAP_PRIM_SOURCE_CODE_ESCROW', 'Source Code Escrow', 'Identifies source code escrow obligations or release conditions.', ['Source Code Escrow'], ['software-continuity', 'escrow'], ['source code', 'escrow'], ['release']),
  primitive('TAP_PRIM_SURVIVAL', 'Survival', 'Identifies obligations that survive termination or expiration.', [], ['post-termination', 'continuing-obligations'], ['survive'], ['termination', 'expiration']),
  primitive('TAP_PRIM_TERMINATION', 'Termination', 'Identifies rights, triggers, or dates for ending the agreement.', ['Expiration Date', 'Termination For Convenience'], ['termination', 'contract-duration'], ['termination'], ['expire', 'expiration']),
  primitive('TAP_PRIM_UNCAPPED_LIABILITY', 'Uncapped Liability', 'Identifies liabilities excluded from liability caps.', ['Uncapped Liability'], ['liability-exclusions', 'damages'], ['uncapped', 'liability'], ['not limited', 'exclude']),
  primitive('TAP_PRIM_WARRANTY', 'Warranty', 'Identifies warranty obligations, disclaimers, or duration.', ['Warranty Duration'], ['warranty', 'performance'], ['warranty'], ['represent', 'duration'])
].sort((a, b) => a.primitiveId.localeCompare(b.primitiveId));

export function getMappedPrimitiveIdsForTapCategoryName(categoryName: string): string[] {
  return [...(TAP_CATEGORY_TO_PRIMITIVE_IDS[categoryName] || [])].sort();
}

export function getMappedPrimitiveIdsForTapCategoryId(categoryId: string): string[] {
  return TAP_PRIMITIVES
    .filter((primitive) => primitive.mappedTapCategoryIds.includes(categoryId))
    .map((primitive) => primitive.primitiveId)
    .sort();
}
