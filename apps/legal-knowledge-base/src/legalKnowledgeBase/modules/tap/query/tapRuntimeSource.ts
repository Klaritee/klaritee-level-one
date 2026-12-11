import fs from 'fs/promises';
import path from 'path';
import { getTapRuntimeRoot } from './tapRuntimePaths.js';
import type { TapRuntimeQueryOptions } from './tapQueryTypes.js';

const REMOTE_BASE_URL_ENV = 'LEGAL_KNOWLEDGE_BASE_RUNTIME_BASE_URL';
const REMOTE_BEARER_TOKEN_ENV = 'LEGAL_KNOWLEDGE_BASE_RUNTIME_BEARER_TOKEN';

function normalizedRemoteBaseUrl(): string | undefined {
  const value = process.env[REMOTE_BASE_URL_ENV]?.trim();
  return value ? value.replace(/\/+$/, '') : undefined;
}

function normalizedRelativePath(relativePath: string): string {
  const normalized = relativePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.split('/').some((segment) => segment === '..')) {
    throw new Error(`Invalid TAP runtime relative path: ${relativePath}`);
  }
  return normalized;
}

function remoteRuntimeUrl(baseUrl: string, relativePath: string): string {
  const encodedPath = normalizedRelativePath(relativePath)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  return `${baseUrl}/${encodedPath}`;
}

export function getTapRuntimeSourceKey(options: TapRuntimeQueryOptions = {}): string {
  const remoteBaseUrl = normalizedRemoteBaseUrl();
  if (remoteBaseUrl) return `remote:${remoteBaseUrl}`;
  return `local:${getTapRuntimeRoot(options)}`;
}

export function isTapRemoteRuntimeConfigured(): boolean {
  return Boolean(normalizedRemoteBaseUrl());
}

export async function readTapRuntimeText(relativePath: string, options: TapRuntimeQueryOptions = {}): Promise<string> {
  const remoteBaseUrl = normalizedRemoteBaseUrl();
  const safeRelativePath = normalizedRelativePath(relativePath);

  if (!remoteBaseUrl) {
    return fs.readFile(path.join(getTapRuntimeRoot(options), safeRelativePath), 'utf8');
  }

  const token = process.env[REMOTE_BEARER_TOKEN_ENV]?.trim();
  const headers: Record<string, string> = {};
  if (token) headers.authorization = `Bearer ${token}`;

  const response = await fetch(remoteRuntimeUrl(remoteBaseUrl, safeRelativePath), {
    method: 'GET',
    headers,
    cache: 'force-cache'
  });

  if (!response.ok) {
    throw new Error(`TAP runtime remote read failed (${response.status}) for ${safeRelativePath}.`);
  }

  return response.text();
}
