import path from 'path';
import { TAP_COMMITTED_RUNTIME_ROOT } from '../integrity/tapCommittedRuntime.js';

/**
 * Explicit inputs and outputs of the TAP import and runtime build. There is no default target and no fallback
 * from one input to another: the caller names the target with `--target=fixture` or `--target=raw`.
 *
 * - `fixture`: the committed synthetic CUAD-compatible fixture, built into `data/sources/tap/fixtures/`.
 * - `raw`: a CUAD v1 corpus placed in `data/sources/tap/raw/`, built into `data/sources/tap/build/`.
 *
 * Neither target writes to the committed runtime in `data/sources/tap/normalized/runtime`.
 */
export type TapBuildTargetName = 'fixture' | 'raw';

export interface TapBuildTarget {
  name: TapBuildTargetName;
  inputRoot: string;
  normalizedRoot: string;
  runtimeRoot: string;
}

const TARGET_FLAG = '--target=';

export function resolveTapBuildTarget(argv: readonly string[] = process.argv.slice(2), root: string = process.cwd()): TapBuildTarget {
  const flags = argv.filter((argument) => argument.startsWith(TARGET_FLAG));
  if (flags.length !== 1) {
    throw new Error('Specify exactly one build target: --target=fixture or --target=raw.');
  }
  const name = flags[0].slice(TARGET_FLAG.length);
  const tap = path.join(root, 'data', 'sources', 'tap');
  let target: TapBuildTarget;
  if (name === 'fixture') {
    const fixtures = path.join(tap, 'fixtures');
    target = { name, inputRoot: path.join(fixtures, 'cuad'), normalizedRoot: path.join(fixtures, 'normalized'), runtimeRoot: path.join(fixtures, 'runtime') };
  } else if (name === 'raw') {
    const build = path.join(tap, 'build');
    target = { name, inputRoot: path.join(tap, 'raw'), normalizedRoot: path.join(build, 'normalized'), runtimeRoot: path.join(build, 'runtime') };
  } else {
    throw new Error(`Unknown build target "${name}". Use --target=fixture or --target=raw.`);
  }
  assertNotCommittedRuntimeRoot(target.runtimeRoot);
  return target;
}

function contains(parent: string, child: string): boolean {
  const relative = path.relative(parent, child);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

/**
 * The runtime builder deletes and recreates its output directory. That directory must not be the committed
 * runtime, contain it, or lie inside it.
 */
export function assertNotCommittedRuntimeRoot(runtimeRoot: string): void {
  const candidate = path.resolve(runtimeRoot);
  if (contains(candidate, TAP_COMMITTED_RUNTIME_ROOT) || contains(TAP_COMMITTED_RUNTIME_ROOT, candidate)) {
    throw new Error(`Refusing to build into a directory that overlaps the committed TAP runtime: ${candidate}`);
  }
}
