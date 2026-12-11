import path from 'path';

export interface TapRuntimePathOptions {
  runtimeRoot?: string;
}

/** Resolution order: explicit `runtimeRoot`, then `LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT`, then the committed runtime under the working directory. */
export function getTapRuntimeRoot(options: TapRuntimePathOptions = {}): string {
  const configuredRoot = options.runtimeRoot || process.env.LEGAL_KNOWLEDGE_BASE_RUNTIME_ROOT?.trim();
  return configuredRoot ? path.resolve(configuredRoot) : path.join(process.cwd(), 'data', 'sources', 'tap', 'normalized', 'runtime');
}

export function getTapRuntimeManifestPath(options: TapRuntimePathOptions = {}): string {
  return path.join(getTapRuntimeRoot(options), 'tapRuntimeManifest.json');
}

export function getTapRuntimeIndexPath(indexName: 'byCategory' | 'byPrimitive' | 'byContract' | 'byAnchor' | 'byReferenceId', options: TapRuntimePathOptions = {}): string {
  return path.join(getTapRuntimeRoot(options), 'indexes', `${indexName}.json`);
}

export function getTapReferenceShardPath(shardIdOrFileName: string | number, options: TapRuntimePathOptions = {}): string {
  const shardFile = typeof shardIdOrFileName === 'number'
    ? `shard-${String(shardIdOrFileName).padStart(4, '0')}.json`
    : shardIdOrFileName;
  return path.join(getTapRuntimeRoot(options), 'references', shardFile);
}
