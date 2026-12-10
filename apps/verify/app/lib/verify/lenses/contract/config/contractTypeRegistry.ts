import type { ContractType } from "../types";

export const CONTRACT_TYPE_REGISTRY: Record<
  ContractType,
  {
    displayName: string;
    shortName: string;
    description: string;
    icon: string;
  }
> = {
  general: {
    displayName: "General Contract Assessment",
    shortName: "General",
    description:
      "Balanced baseline assessment for agreements that do not fit a specific contract genre.",
    icon: "FileText",
  },
  msa: {
    displayName: "Master Services Agreement",
    shortName: "MSA",
    description:
      "Foundational services relationship with balanced negotiation expected.",
    icon: "FileText",
  },
  nda: {
    displayName: "Non-Disclosure Agreement",
    shortName: "NDA",
    description:
      "Confidentiality-focused. Clause creep beyond confidentiality is suspect.",
    icon: "Lock",
  },
  saas_license: {
    displayName: "SaaS / Software License",
    shortName: "SaaS",
    description:
      "Technology-specific with IP, data rights, SLA commitments, and renewals.",
    icon: "Cloud",
  },
  employment: {
    displayName: "Employment Agreement",
    shortName: "Employment",
    description:
      "Employee-employer relationship. Restrictive covenant reasonableness is key.",
    icon: "Users",
  },
  non_compete: {
    displayName: "Non-Compete Agreement",
    shortName: "Non-Compete",
    description:
      "Standalone restrictive covenant. Time, geography, and scope reasonableness matter most.",
    icon: "Shield",
  },
  licensing: {
    displayName: "Licensing Agreement",
    shortName: "License",
    description:
      "IP rights grant. Scope of license, royalties, restrictions, and reversion are central.",
    icon: "Key",
  },
  partnership_jv: {
    displayName: "Partnership / Joint Venture",
    shortName: "JV",
    description:
      "Multi-party governance, capital allocation, and shared control structure.",
    icon: "Handshake",
  },
  vendor_procurement: {
    displayName: "Vendor / Procurement Agreement",
    shortName: "Vendor",
    description:
      "Buyer-vendor relationship with performance standards, acceptance, and payment alignment.",
    icon: "ShoppingCart",
  },
};
