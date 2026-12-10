// app/lib/llm/client.ts
// Shared LLM client — raw fetch() to OpenAI, matching existing codebase pattern.
// All Contract Lens calls enforce temperature: 0.
// Never propagates errors to API response — all callers catch and fall back.

// ─── ERROR TYPES ─────────────────────────────────────────────

export class LLMDisabledError extends Error {
  constructor(msg = "LLM layer disabled via environment flag") {
    super(msg);
    this.name = "LLMDisabledError";
  }
}

export class LLMUnavailableError extends Error {
  constructor(msg = "LLM service unavailable") {
    super(msg);
    this.name = "LLMUnavailableError";
  }
}

export class LLMTimeoutError extends Error {
  constructor(msg = "LLM request timed out") {
    super(msg);
    this.name = "LLMTimeoutError";
  }
}

export class LLMRateLimitError extends Error {
  constructor(msg = "LLM rate limit exceeded") {
    super(msg);
    this.name = "LLMRateLimitError";
  }
}

export class LLMSchemaError extends Error {
  constructor(msg = "LLM response failed schema validation") {
    super(msg);
    this.name = "LLMSchemaError";
  }
}

// ─── TYPES ───────────────────────────────────────────────────

export type LLMResponse = {
  text: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
};

export type LLMCallLog = {
  purpose: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  success: boolean;
  errorType?: "unavailable" | "timeout" | "rate_limit" | "schema_failure" | "disabled";
};

// ─── LOGGING ─────────────────────────────────────────────────

function logLLMCall(entry: LLMCallLog): void {
  const level = entry.success ? "info" : "warn";
  console[level](
    `[LLM] ${entry.purpose} | model=${entry.model} in=${entry.inputTokens} out=${entry.outputTokens} ${entry.durationMs}ms ${entry.success ? "OK" : `FAIL:${entry.errorType}`}`
  );
}

// ─── MODEL CONFIG ────────────────────────────────────────────

const LLM_MODEL = "gpt-4o-mini";
const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

// ─── MAIN CALL ───────────────────────────────────────────────

export async function callLLM(options: {
  systemPrompt: string;
  userPrompt: string;
  maxTokens?: number;
  temperature?: number;
  purpose: string;
  timeoutMs?: number;
  /** Caller-supplied model. Omitted by every existing caller, which keeps LLM_MODEL. */
  model?: string;
  /** Caller-supplied credential. Omitted by every existing caller, which keeps OPENAI_API_KEY. */
  apiKey?: string;
}): Promise<LLMResponse> {
  const t0 = performance.now();
  const model = options.model ?? LLM_MODEL;

  // Check DISABLE_LLM flag first
  if (process.env.DISABLE_LLM === "true") {
    logLLMCall({
      purpose: options.purpose,
      model,
      inputTokens: 0,
      outputTokens: 0,
      durationMs: 0,
      success: false,
      errorType: "disabled",
    });
    throw new LLMDisabledError();
  }

  const apiKey = options.apiKey ?? process.env.OPENAI_API_KEY;
  if (!apiKey) {
    logLLMCall({
      purpose: options.purpose,
      model,
      inputTokens: 0,
      outputTokens: 0,
      durationMs: Math.round(performance.now() - t0),
      success: false,
      errorType: "unavailable",
    });
    throw new LLMUnavailableError("OPENAI_API_KEY not configured");
  }

  const controller = new AbortController();
  const timeout = options.timeoutMs ?? 10_000;
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: options.temperature ?? 0,
        max_tokens: options.maxTokens ?? 1024,
        messages: [
          { role: "system", content: options.systemPrompt },
          { role: "user", content: options.userPrompt },
        ],
      }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      const durationMs = Math.round(performance.now() - t0);
      logLLMCall({ purpose: options.purpose, model, inputTokens: 0, outputTokens: 0, durationMs, success: false, errorType: "rate_limit" });
      throw new LLMRateLimitError();
    }

    if (!response.ok) {
      const durationMs = Math.round(performance.now() - t0);
      logLLMCall({ purpose: options.purpose, model, inputTokens: 0, outputTokens: 0, durationMs, success: false, errorType: "unavailable" });
      throw new LLMUnavailableError(`OpenAI returned ${response.status}`);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    const inputTokens = data.usage?.prompt_tokens ?? 0;
    const outputTokens = data.usage?.completion_tokens ?? 0;
    const durationMs = Math.round(performance.now() - t0);

    logLLMCall({ purpose: options.purpose, model, inputTokens, outputTokens, durationMs, success: true });

    return { text, inputTokens, outputTokens, durationMs };
  } catch (err) {
    const durationMs = Math.round(performance.now() - t0);

    if (err instanceof LLMDisabledError || err instanceof LLMRateLimitError || err instanceof LLMUnavailableError) {
      throw err;
    }

    if (err instanceof DOMException && err.name === "AbortError") {
      logLLMCall({ purpose: options.purpose, model, inputTokens: 0, outputTokens: 0, durationMs, success: false, errorType: "timeout" });
      throw new LLMTimeoutError();
    }

    logLLMCall({ purpose: options.purpose, model, inputTokens: 0, outputTokens: 0, durationMs, success: false, errorType: "unavailable" });
    throw new LLMUnavailableError(err instanceof Error ? err.message : "Unknown error");
  } finally {
    clearTimeout(timer);
  }
}
