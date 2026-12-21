/**
 * Klaritee Focus MCP: the connection-local, in-memory analysis store.
 *
 * One store belongs to one MCP server instance, and serveStdio builds one instance per connection.
 * There is no global store, no enumeration and no access from another connection.
 *
 * Policy (internal constants, never tool arguments):
 *   - at most MAX_STORED_ANALYSES entries; adding one more evicts the least recently used
 *   - an entry idle for ANALYSIS_IDLE_EXPIRY_MS or longer is removed
 *   - expiry is checked on every store operation and by an unreferenced sweep timer, so expired
 *     data does not stay in an idle process
 *   - clear() on release, connection close and process shutdown
 *
 * Memory only. Nothing is written to disk, sent over a network or logged. The store holds the
 * StoredAnalysis values it is given and nothing else.
 */

import type { StoredAnalysis } from "./projectAnalysis";

export const MAX_STORED_ANALYSES = 4;
export const ANALYSIS_IDLE_EXPIRY_MS = 30 * 60 * 1000;
export const ANALYSIS_SWEEP_INTERVAL_MS = 60 * 1000;

export type AnalysisStoreOptions = {
  maxEntries?: number;
  idleExpiryMs?: number;
  sweepIntervalMs?: number;
  /** Clock in milliseconds. Tests inject a controlled clock. */
  now?: () => number;
};

type Entry = { analysis: StoredAnalysis; lastUsedAt: number };

export class AnalysisStore {
  private readonly entries = new Map<string, Entry>();
  private readonly maxEntries: number;
  private readonly idleExpiryMs: number;
  private readonly sweepIntervalMs: number;
  private readonly now: () => number;
  private sweepTimer: ReturnType<typeof setInterval> | undefined;
  private closed = false;

  constructor(options: AnalysisStoreOptions = {}) {
    this.maxEntries = options.maxEntries ?? MAX_STORED_ANALYSES;
    this.idleExpiryMs = options.idleExpiryMs ?? ANALYSIS_IDLE_EXPIRY_MS;
    this.sweepIntervalMs = options.sweepIntervalMs ?? ANALYSIS_SWEEP_INTERVAL_MS;
    this.now = options.now ?? Date.now;
  }

  /** Number of live entries after expired entries are removed. */
  get size(): number {
    this.removeExpired();
    return this.entries.size;
  }

  /** Live analysis ids, least recently used first. For tests and diagnostics inside this process only. */
  ids(): string[] {
    this.removeExpired();
    return [...this.entries.keys()];
  }

  /**
   * Stores the analysis under its analysisId. The same analysisId again refreshes the entry and
   * never duplicates it. Returns false when the store is closed, so nothing is retained after close.
   */
  put(analysis: StoredAnalysis): boolean {
    if (this.closed) return false;
    this.removeExpired();
    this.entries.delete(analysis.analysisId);
    this.entries.set(analysis.analysisId, { analysis, lastUsedAt: this.now() });
    while (this.entries.size > this.maxEntries) {
      const oldest = this.entries.keys().next().value as string;
      this.entries.delete(oldest);
    }
    this.startSweep();
    return true;
  }

  /** The analysis, marked as just used, or undefined when it is not available. */
  get(analysisId: string): StoredAnalysis | undefined {
    this.removeExpired();
    const entry = this.entries.get(analysisId);
    if (!entry) return undefined;
    this.entries.delete(analysisId);
    entry.lastUsedAt = this.now();
    this.entries.set(analysisId, entry);
    return entry.analysis;
  }

  /** Removes the analysis if present. The caller cannot learn whether it was present. */
  release(analysisId: string): void {
    this.entries.delete(analysisId);
    this.removeExpired();
  }

  /** Removes every entry. */
  clear(): void {
    this.entries.clear();
    this.stopSweep();
  }

  /** Removes every entry and refuses further entries. Used when the connection closes. */
  close(): void {
    this.closed = true;
    this.clear();
  }

  /** Removes every entry idle for idleExpiryMs or longer. */
  removeExpired(): void {
    const now = this.now();
    for (const [id, entry] of this.entries) {
      if (now - entry.lastUsedAt >= this.idleExpiryMs) this.entries.delete(id);
    }
    if (this.entries.size === 0) this.stopSweep();
  }

  private startSweep(): void {
    if (this.sweepTimer !== undefined) return;
    this.sweepTimer = setInterval(() => this.removeExpired(), this.sweepIntervalMs);
    // The timer must never keep the process alive on its own.
    this.sweepTimer.unref();
  }

  private stopSweep(): void {
    if (this.sweepTimer === undefined) return;
    clearInterval(this.sweepTimer);
    this.sweepTimer = undefined;
  }
}
