import type { NextConfig } from "next";

/** Published Correction Geometry URLs that predate the canonical Sciences records and Mathematics entries. */
const correctionGeometry: Record<string, string> = {
  "correction-geometry": "/science/record/SCI-EE-10X-CORRECTION-GEOMETRY-FRAMEWORK",
  "correction-geometry-definitions": "/science/record/SCI-EE-10X-DEFINITIONS",
  "energy-escalation-law": "/science/record/SCI-EE-10X-ESCALATION-LAW-PRINCIPLE",
  "interpretive-efficiency-collapse": "/science/record/SCI-EE-10X-EFFICIENCY-COLLAPSE-PRINCIPLE",
  "interpretive-asymptotic-failure": "/science/record/SCI-EE-10X-ASYMPTOTIC-FAILURE-PRINCIPLE",
  "collapse-manifold": "/science/record/SCI-EE-10X-COLLAPSE-MANIFOLD-FRAMEWORK",
  "igi-convergence-map": "/science/record/SCI-EE-10X-CONVERGENCE-MAP-FRAMEWORK",
  "pseudo-understanding-spiral": "/science/record/SCI-EE-10X-PSEUDO-UNDERSTANDING-MECHANISM",
  "curvature-saturation-limit": "/science/mathematics/ee10x-curvature-saturation-limit",
  "semantic-overfit-pressure": "/science/mathematics/ee10x-semantic-overfit-pressure",
  "interpretive-divergence-coefficient": "/science/mathematics/ee10x-interpretive-divergence-coefficient",
  "synthetic-geometry-emergence-line": "/science/mathematics/ee10x-synthetic-geometry-emergence-line",
  "curvature-inversion-threshold": "/science/mathematics/ee10x-curvature-inversion-threshold",
  "structural-collapse-function": "/science/mathematics/ee10x-structural-collapse-function",
  "convergence-impossibility-proof": "/science/mathematics/ee10x-convergence-impossibility-proof",
  "95-barrier-theorem": "/science/mathematics/ee10x-95-barrier-theorem",
  "escalation-catastrophe-curve": "/science/mathematics/ee10x-escalation-catastrophe-curve",
  "structural-integrity-gradient": "/science/mathematics/ee10x-structural-integrity-gradient",
  "predictive-divergence-surface": "/science/mathematics/ee10x-predictive-divergence-surface",
};

/** Research papers that had their own reading layout before Step 2. Each now reads on its record page, with its figures. */
const retiredPaperRoutes: Record<string, string> = {
  "/science/melnychuk-law": "/science/record/SCI-GDL-26-MELNYCHUK-LAW",
  "/science/energy-escalation": "/science/record/SCI-EE-10X-ENERGY-ESCALATION",
};

const nextConfig: NextConfig = {
  async redirects() {
    return [
      ...Object.entries(correctionGeometry).map(([slug, destination]) => ({
        source: "/science/correction-geometry/" + slug,
        destination,
        permanent: true,
      })),
      ...Object.entries(retiredPaperRoutes).map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },
};

export default nextConfig;
