import type { LkbServerConfig } from './lkbServerTypes.js';

export type LkbEnvironment = 'production' | 'development' | 'test' | string;

export type LkbEnvConfig = LkbServerConfig & {
  nodeEnv: LkbEnvironment;
  requireApiKey: boolean;
  runtimeRootConfigured: boolean;
};

export function isApiKeyRequired(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.LKB_REQUIRE_API_KEY === 'true') return true;
  if (env.LKB_REQUIRE_API_KEY === 'false') return false;
  return env.NODE_ENV === 'production';
}

export function loadLkbEnv(env: NodeJS.ProcessEnv = process.env): LkbEnvConfig {
  const parsedPort = Number(env.PORT);
  const requireApiKey = isApiKeyRequired(env);
  const apiKey = env.LKB_API_KEY;

  if (requireApiKey && !apiKey) {
    throw new Error('LKB_API_KEY is required when NODE_ENV is production or LKB_REQUIRE_API_KEY is true.');
  }

  return {
    port: Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 4001,
    nodeEnv: env.NODE_ENV ?? 'development',
    apiKey,
    runtimeRoot: env.LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT,
    requireApiKey,
    runtimeRootConfigured: Boolean(env.LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT)
  };
}
