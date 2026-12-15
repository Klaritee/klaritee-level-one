import { NextResponse } from "next/server";

import { authenticateApiKey, presentsApiKey } from "../apiKeys/apiKeys";
import { logServerFault } from "../serverLog";
import { runCraneShoreeTermAnalysis } from "../../src/craneShoree/engine/runCraneShoreeTermAnalysis";
import { buildTermGroups } from "../../src/craneShoree/presentation/buildTermHighlights";

/**
 * POST /api/analyze/contract, kept out of the route file so it can be exercised by the test
 * build, which cannot load modules that import through the @/ alias. The route file binds the
 * session lookup and calls handleContractAnalysis.
 *
 * Two ways to identify the caller:
 *
 *   Authorization: Bearer kf_...   A Focus API key. Authenticated by lib/apiKeys/apiKeys.ts. A key
 *                                  that fails authentication is refused; the request does not fall
 *                                  back to a session.
 *   anything else                  The signed-in session. This includes a session token sent as a
 *                                  bearer token.
 *
 * Either way the request then runs the same contract engine and returns the same result. There is
 * no second implementation.
 */

export type ContractAnalysisDependencies = {
  getSessionUserId: () => Promise<string | null>;
};

/**
 * Operational context for fault logs. Fixed values only: faults are logged through
 * logServerFault, which records the event, the error class and a machine code, and never the
 * error's message or the request (contract text, headers, keys).
 */
const LOG_CONTEXT = { route: "/api/analyze/contract" } as const;

/**
 * Idempotency-Key remains an allowed request header so that existing integrations which send it
 * keep passing the CORS preflight. The server does not read it.
 */
export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Idempotency-Key",
};

function json(
  body: unknown,
  options: {
    status?: number;
    headers?: Record<string, string>;
  } = {},
) {
  return NextResponse.json(body, {
    status: options.status ?? 200,
    headers: {
      ...CORS_HEADERS,
      ...(options.headers ?? {}),
    },
  });
}

export function handleContractAnalysisPreflight() {
  return new Response(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

/** The user this request acts for, or the response that refuses it. */
async function resolveCaller(
  request: Request,
  dependencies: ContractAnalysisDependencies,
): Promise<{ userId: string; authMethod: "api_key" | "session" } | { refusal: Response }> {
  const authorization = request.headers.get("Authorization");

  if (presentsApiKey(authorization)) {
    let authentication;
    try {
      authentication = await authenticateApiKey(authorization);
    } catch (error) {
      logServerFault("focus.api_keys.authentication_failed", error, { ...LOG_CONTEXT, authMethod: "api_key" });
      return {
        refusal: json(
          {
            error: "API key verification is temporarily unavailable. Please try again shortly.",
            code: "API_KEYS_UNAVAILABLE",
          },
          { status: 503 },
        ),
      };
    }

    if (!authentication.ok) {
      return {
        refusal: json(
          { error: authentication.message, code: authentication.code },
          { status: authentication.status },
        ),
      };
    }

    return { userId: authentication.owner.id, authMethod: "api_key" };
  }

  const userId = await dependencies.getSessionUserId();
  if (!userId) return { refusal: json({ error: "Sign in required", code: "UNAUTHORIZED" }, { status: 401 }) };
  return { userId, authMethod: "session" };
}

export async function handleContractAnalysis(
  request: Request,
  dependencies: ContractAnalysisDependencies,
): Promise<Response> {
  const caller = await resolveCaller(request, dependencies);
  if ("refusal" in caller) return caller.refusal;
  const faultContext = { ...LOG_CONTEXT, authMethod: caller.authMethod };
  const body: unknown = await request.json().catch(() => null);

  const text =
    body &&
    typeof body === "object" &&
    "text" in body &&
    typeof body.text === "string"
      ? body.text
      : "";

  if (!text.trim()) {
    return json(
      {
        error: "Contract text is required.",
      },
      {
        status: 400,
      },
    );
  }

  let result;

  try {
    result = runCraneShoreeTermAnalysis(text);
  } catch (error) {
    logServerFault("focus.contract_analysis.engine_failed", error, faultContext);

    return json(
      {
        error: "Contract analysis failed.",
        code: "ENGINE_FAILURE",
      },
      {
        status: 500,
      },
    );
  }

  return json({
    ...result,
    groups: buildTermGroups(result.occurrences),
  });
}
