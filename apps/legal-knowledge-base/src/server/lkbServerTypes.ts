import type { IncomingMessage, ServerResponse } from 'node:http';
import type { ContractsLegalBaselineResult } from '../legalKnowledgeBase/adapters/contracts/contractsAdapterTypes.js';

export type LkbAuthMode = 'api_key' | 'dev_no_api_key';

export type LkbServerConfig = {
  port: number;
  apiKey?: string;
  runtimeRoot?: string;
  nodeEnv?: string;
  requireApiKey?: boolean;
  runtimeRootConfigured?: boolean;
};

export type LkbRequestContext = {
  config: LkbServerConfig;
  authMode: LkbAuthMode;
};

export type LkbJsonResponse = {
  status: number;
  body: unknown;
};

export type ContractsLegalBaselineApiSuccess = {
  ok: true;
  engine: 'legal_knowledge_base';
  endpoint: 'contracts_legal_baseline';
  authMode: LkbAuthMode;
  legalBaseline: ContractsLegalBaselineResult;
};

export type LkbApiErrorCode = 'INVALID_JSON' | 'INVALID_BODY' | 'UNAUTHORIZED' | 'METHOD_NOT_ALLOWED' | 'NOT_FOUND' | 'INTERNAL_SERVER_ERROR' | 'LKB_RUNTIME_NOT_READY';

export type LkbApiErrorResponse = {
  ok: false;
  engine: 'legal_knowledge_base';
  endpoint: 'contracts_legal_baseline' | 'health' | 'ready' | 'unknown';
  error: {
    code: LkbApiErrorCode | string;
    message: string;
  };
};

export type LkbRouteHandler = (request: IncomingMessage, response: ServerResponse, context: LkbRequestContext) => Promise<void> | void;
