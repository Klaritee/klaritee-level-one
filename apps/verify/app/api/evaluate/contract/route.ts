// Klaritee Level One — local, stateless Contract Lens endpoint.
import { NextRequest, NextResponse } from "next/server";
import { runContractEvaluationPipeline } from "@/app/lib/verify/lenses/contract/runContractEvaluationPipeline";
import { CONTRACT_TYPE_REGISTRY } from "@/app/lib/verify/lenses/contract/config/contractTypeRegistry";
import type { ContractType } from "@/app/lib/verify/lenses/contract/types";

export const runtime = "nodejs";

const MAX_DOCUMENT_SIZE = 500 * 1024;
const REQUEST_TIMEOUT_MS = 30_000;
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      documentText,
      lens,
      intentStatements,
      includeNegotiationPlan,
      run_id: providedRunId,
      documentType,
      contractType: requestedContractType,
    } = body as {
      documentText?: string;
      lens?: string;
      intentStatements?: Array<{ text: string; category: string }>;
      includeNegotiationPlan?: boolean;
      run_id?: string;
      documentType?: string;
      contractType?: ContractType;
    };

    if (lens !== undefined && lens !== "contract") {
      return NextResponse.json({ ok: false, error: "lens must be 'contract'" }, { status: 400, headers: CORS_HEADERS });
    }
    if (!documentText || typeof documentText !== "string" || !documentText.trim()) {
      return NextResponse.json({ ok: false, error: "EMPTY_TEXT" }, { status: 400, headers: CORS_HEADERS });
    }
    if (new TextEncoder().encode(documentText).length > MAX_DOCUMENT_SIZE) {
      return NextResponse.json({ ok: false, error: "TEXT_TOO_LARGE" }, { status: 413, headers: CORS_HEADERS });
    }

    const contractType =
      requestedContractType && requestedContractType in CONTRACT_TYPE_REGISTRY
        ? requestedContractType
        : "general";

    const pipeline = runContractEvaluationPipeline({
      documentText,
      intentStatements: intentStatements as never,
      includeExplanations: false,
      includeRedlines: false,
      includeNegotiationPlan: includeNegotiationPlan ?? true,
      run_id: providedRunId,
      documentType: documentType ?? "generic",
      contractType,
    });
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Request timeout")), REQUEST_TIMEOUT_MS)
    );
    const result = await Promise.race([pipeline, timeout]);
    return NextResponse.json(result, { headers: CORS_HEADERS });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      {
        ok: false,
        error: message === "Request timeout" ? "ANALYSIS_TIMEOUT" : "ANALYSIS_FAILED",
        detail: message,
      },
      { status: message === "Request timeout" ? 504 : 500, headers: CORS_HEADERS }
    );
  }
}
