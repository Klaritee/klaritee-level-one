import { getSessionUserId } from "@/lib/auth/session";

import {
  handleContractAnalysis,
  handleContractAnalysisPreflight,
} from "@/lib/contractAnalysis/handleContractAnalysis";

/**
 * POST /api/analyze/contract
 *
 * Accepts the signed-in session or an Authorization: Bearer kf_contracts_ API key. Both run the
 * same engine and return the same result. The handling lives in
 * lib/contractAnalysis/handleContractAnalysis.ts.
 */
export const runtime = "nodejs";

export async function OPTIONS() {
  return handleContractAnalysisPreflight();
}

export async function POST(request: Request) {
  return handleContractAnalysis(request, {
    getSessionUserId,
  });
}
