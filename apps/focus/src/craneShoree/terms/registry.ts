// Crane & Shoree — assembled legal-term registry.
//
// The registry is the single lexical authority. It is assembled from data-only
// entry files (per-category homes, plus the earlier batch files), validated +
// ordered + frozen by normalizeTermRegistry (which fails loudly on any
// collision), and exported as the frozen source of truth.

import { normalizeTermRegistry } from "./normalizeRegistry";
import type { ContractTermEntry } from "./types";
import { contractBasicsEntries } from "./entries/contractBasics";
import { dutiesAndPermissionsEntries } from "./entries/dutiesAndPermissions";
import { performanceStandardsEntries } from "./entries/performanceStandards";
import { paymentAndFeesEntries } from "./entries/paymentAndFees";
import { paymentConsequencesEntries } from "./entries/paymentConsequences";
import { termAndRenewalEntries } from "./entries/termAndRenewal";
import { terminationEntries } from "./entries/termination";
import { liabilityAndDamagesEntries } from "./entries/liabilityAndDamages";
import { liabilityCapsAndRiskAllocationEntries } from "./entries/liabilityCapsAndRiskAllocation";
import { indemnificationEntries } from "./entries/indemnification";
import { warrantiesAndDisclaimersEntries } from "./entries/warrantiesAndDisclaimers";
import { confidentialityEntries } from "./entries/confidentiality";
import { intellectualPropertyEntries } from "./entries/intellectualProperty";
import { dataPrivacyAndSecurityEntries } from "./entries/dataPrivacyAndSecurity";
import { employmentAndRestrictiveCovenantsEntries } from "./entries/employmentAndRestrictiveCovenants";
import { assignmentAndControlEntries } from "./entries/assignmentAndControl";
import { disputesAndRemediesEntries } from "./entries/disputesAndRemedies";
import { noticesAndTimingEntries } from "./entries/noticesAndTiming";
import { boilerplateAndInterpretationEntries } from "./entries/boilerplateAndInterpretation";
import { mergersAndTransactionsEntries } from "./entries/mergersAndTransactions";
import { ownershipAndEquityEntries } from "./entries/ownershipAndEquity";
import { batch1Entries } from "./entries/batch1";
import { mnaEntries } from "./entries/mnaTerms";
import { phraseBatch2Performance } from "./entries/phraseBatch2Performance";
import { phraseBatch2Payment } from "./entries/phraseBatch2Payment";
import { phraseBatch2TermTermination } from "./entries/phraseBatch2TermTermination";
import { phraseBatch2Liability } from "./entries/phraseBatch2Liability";
import { phraseBatch2Indemnification } from "./entries/phraseBatch2Indemnification";
import { phraseBatch2Warranties } from "./entries/phraseBatch2Warranties";
import { phraseBatch2DataConfidentiality } from "./entries/phraseBatch2DataConfidentiality";
import { phraseBatch2IpLicensing } from "./entries/phraseBatch2IpLicensing";
import { phraseBatch2Disputes } from "./entries/phraseBatch2Disputes";
import { phraseBatch3Interpretation } from "./entries/phraseBatch3Interpretation";
import { phraseBatch3ClosingFinance } from "./entries/phraseBatch3ClosingFinance";
import { phraseBatch3CorporateOwnership } from "./entries/phraseBatch3CorporateOwnership";
import { phraseBatch3EmploymentRemedies } from "./entries/phraseBatch3EmploymentRemedies";
import { phraseBatch4Caps } from "./entries/phraseBatch4Caps";
import { phraseBatch4Insurance } from "./entries/phraseBatch4Insurance";
import { phraseBatch4Carveouts } from "./entries/phraseBatch4Carveouts";
import { phraseBatch4Damages } from "./entries/phraseBatch4Damages";
import { phraseBatch4IndemnityInteraction } from "./entries/phraseBatch4IndemnityInteraction";
import { phraseBatch4CoreTerms } from "./entries/phraseBatch4CoreTerms";
import { phraseBatch5LiabilityWarranties } from "./entries/phraseBatch5LiabilityWarranties";
import { phraseBatch5LicenseIp } from "./entries/phraseBatch5LicenseIp";
import { phraseBatch5DataAiSecurity } from "./entries/phraseBatch5DataAiSecurity";
import { phraseBatch5ServiceTermPayment } from "./entries/phraseBatch5ServiceTermPayment";
import { phraseBatch5Indemnification } from "./entries/phraseBatch5Indemnification";
import { phraseBatch5Boilerplate } from "./entries/phraseBatch5Boilerplate";
import { phraseBatch6BasicsNotices } from "./entries/phraseBatch6BasicsNotices";
import { phraseBatch6DataSecurity } from "./entries/phraseBatch6DataSecurity";
import { phraseBatch6IntellectualProperty } from "./entries/phraseBatch6IntellectualProperty";
import { phraseBatch6Confidentiality } from "./entries/phraseBatch6Confidentiality";
import { phraseBatch6WarrantiesIndemnity } from "./entries/phraseBatch6WarrantiesIndemnity";
import { phraseBatch6PaymentPerformanceTermination } from "./entries/phraseBatch6PaymentPerformanceTermination";
import { phraseBatch6BoilerplateAssignment } from "./entries/phraseBatch6BoilerplateAssignment";
import { phraseBatch7PerformanceOperational } from "./entries/phraseBatch7PerformanceOperational";
import { phraseBatch7DataConfidentiality } from "./entries/phraseBatch7DataConfidentiality";
import { phraseBatch7LiabilityTermination } from "./entries/phraseBatch7LiabilityTermination";
import { phraseBatch7GeneralContract } from "./entries/phraseBatch7GeneralContract";

export const CRANE_SHOREE_REGISTRY_ID = "crane-shoree-legal-terms";
export const CRANE_SHOREE_REGISTRY_VERSION = "1.0.0";

// Assembled from data-only entry files: one home per subject category
// (contractBasics, dutiesAndPermissions, and so on), plus the earlier
// foundational, M&A, and phrase files. normalizeTermRegistry validates, orders,
// and freezes the combined set, failing loudly on any id/alias/surface-form
// collision.
export const CRANE_SHOREE_TERM_REGISTRY: readonly ContractTermEntry[] =
  normalizeTermRegistry([
    ...contractBasicsEntries,
    ...dutiesAndPermissionsEntries,
    ...performanceStandardsEntries,
    ...paymentAndFeesEntries,
    ...paymentConsequencesEntries,
    ...termAndRenewalEntries,
    ...terminationEntries,
    ...liabilityAndDamagesEntries,
    ...liabilityCapsAndRiskAllocationEntries,
    ...indemnificationEntries,
    ...warrantiesAndDisclaimersEntries,
    ...confidentialityEntries,
    ...intellectualPropertyEntries,
    ...dataPrivacyAndSecurityEntries,
    ...employmentAndRestrictiveCovenantsEntries,
    ...assignmentAndControlEntries,
    ...disputesAndRemediesEntries,
    ...noticesAndTimingEntries,
    ...boilerplateAndInterpretationEntries,
    ...mergersAndTransactionsEntries,
    ...ownershipAndEquityEntries,
    ...batch1Entries,
    ...mnaEntries,
    ...phraseBatch2Performance,
    ...phraseBatch2Payment,
    ...phraseBatch2TermTermination,
    ...phraseBatch2Liability,
    ...phraseBatch2Indemnification,
    ...phraseBatch2Warranties,
    ...phraseBatch2DataConfidentiality,
    ...phraseBatch2IpLicensing,
    ...phraseBatch2Disputes,
    ...phraseBatch3Interpretation,
    ...phraseBatch3ClosingFinance,
    ...phraseBatch3CorporateOwnership,
    ...phraseBatch3EmploymentRemedies,
    ...phraseBatch4Caps,
    ...phraseBatch4Insurance,
    ...phraseBatch4Carveouts,
    ...phraseBatch4Damages,
    ...phraseBatch4IndemnityInteraction,
    ...phraseBatch4CoreTerms,
    ...phraseBatch5LiabilityWarranties,
    ...phraseBatch5LicenseIp,
    ...phraseBatch5DataAiSecurity,
    ...phraseBatch5ServiceTermPayment,
    ...phraseBatch5Indemnification,
    ...phraseBatch5Boilerplate,
    ...phraseBatch6BasicsNotices,
    ...phraseBatch6DataSecurity,
    ...phraseBatch6IntellectualProperty,
    ...phraseBatch6Confidentiality,
    ...phraseBatch6WarrantiesIndemnity,
    ...phraseBatch6PaymentPerformanceTermination,
    ...phraseBatch6BoilerplateAssignment,
    ...phraseBatch7PerformanceOperational,
    ...phraseBatch7DataConfidentiality,
    ...phraseBatch7LiabilityTermination,
    ...phraseBatch7GeneralContract,
  ]);
