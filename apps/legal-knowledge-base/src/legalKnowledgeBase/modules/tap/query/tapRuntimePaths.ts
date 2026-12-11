import path from 'path';

export interface TapRuntimePathOptions {
  runtimeRoot?: string;
}

export function getTapRuntimeRoot(options: TapRuntimePathOptions = {}): string {
  return options.runtimeRoot ? path.resolve(options.runtimeRoot) : path.join(process.cwd(), 'data', 'sources', 'tap', 'normalized', 'runtime');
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
