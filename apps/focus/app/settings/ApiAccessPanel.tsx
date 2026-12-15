"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";

import type { ApiKeySummary } from "@/lib/apiKeys/apiKeys";
import { describeApiKeyNameProblem, validateApiKeyName } from "@/lib/apiKeys/keyName";

import styles from "./page.module.css";

/**
 * Settings → API Access.
 *
 * Lists, generates and revokes the signed-in user's API keys through /api/api-keys. Keys are
 * generated on the server only. The raw key returned by a successful generation is held in this
 * component's state and nowhere else: never in storage, cookies, the URL or history. It is gone
 * when the user dismisses it, switches Settings section or leaves the page, because each of those
 * unmounts this component or clears that state.
 */

const CONTRACT_ENDPOINT_PATH = "/api/analyze/contract";

const KEY_COLUMNS = ["Name", "Key", "Created", "Last used", "Status"] as const;

const DATE_FORMAT: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" };
const DATE_TIME_FORMAT: Intl.DateTimeFormatOptions = {
  ...DATE_FORMAT,
  hour: "numeric",
  minute: "2-digit",
};

/** Messages for the stable codes the key routes return. Nothing else from the server is shown. */
const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "Your session has ended. Sign in again to manage API keys.",
  INVALID_KEY_NAME: "Enter a key name of 64 characters or fewer.",
  NOT_FOUND: "That key no longer exists.",
  API_KEY_LIMIT_REACHED:
    "You have reached the limit of 10 active API keys. Revoke an existing key before generating another.",
  API_KEYS_UNAVAILABLE: "API keys are temporarily unavailable. Please try again shortly.",
};
const GENERIC_ERROR = "Something went wrong. Please try again.";

function errorMessageFrom(payload: unknown): string {
  const code =
    payload && typeof payload === "object" && "code" in payload && typeof payload.code === "string"
      ? payload.code
      : null;
  return (code && ERROR_MESSAGES[code]) || GENERIC_ERROR;
}

/** The origin this installation is served from, read from the browser. Null during prerender. */
function subscribeToNothing(): () => void {
  return () => {};
}
function useInstallationOrigin(): string | null {
  return useSyncExternalStore(
    subscribeToNothing,
    () => window.location.origin,
    () => null,
  );
}

function formatDate(iso: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(iso).toLocaleDateString("en-US", options);
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be refused in insecure contexts. Leave the label unchanged.
    }
  }

  return (
    <button
      type="button"
      className={styles.copyButton}
      onClick={() => void handleCopy()}
      aria-label={label}
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export default function ApiAccessPanel() {
  const origin = useInstallationOrigin();
  const [keys, setKeys] = useState<ApiKeySummary[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  // Set synchronously, so a second submit in the same tick is refused before React re-renders.
  const operationInFlight = useRef(false);

  const loadKeys = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await fetch("/api/api-keys", { cache: "no-store", signal });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setLoadError(errorMessageFrom(payload));
        return;
      }

      const list =
        payload && typeof payload === "object" && "keys" in payload && Array.isArray(payload.keys)
          ? (payload.keys as ApiKeySummary[])
          : [];
      setKeys(list);
      setLoadError(null);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setLoadError(GENERIC_ERROR);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadKeys(controller.signal);
    return () => controller.abort();
  }, [loadKeys]);

  const nameCheck = validateApiKeyName(name);
  const showNameProblem = !nameCheck.ok && name.length > 0;
  const canGenerate = nameCheck.ok && !creating;

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!nameCheck.ok || operationInFlight.current) return;

    operationInFlight.current = true;
    setCreating(true);
    setActionError(null);

    try {
      const response = await fetch("/api/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: nameCheck.name }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (
        !response.ok ||
        !payload ||
        typeof payload !== "object" ||
        !("key" in payload) ||
        typeof payload.key !== "string" ||
        !("apiKey" in payload)
      ) {
        setActionError(errorMessageFrom(payload));
        return;
      }

      const created = payload.apiKey as ApiKeySummary;
      setNewKey(payload.key);
      setName("");
      setKeys((current) => [created, ...(current ?? []).filter((key) => key.id !== created.id)]);
    } catch {
      setActionError(GENERIC_ERROR);
    } finally {
      operationInFlight.current = false;
      setCreating(false);
    }
  }

  async function handleRevoke(key: ApiKeySummary) {
    if (operationInFlight.current) return;

    const confirmed = window.confirm(
      `Revoke "${key.name}"? Any integration using this key will stop working immediately. This cannot be undone.`,
    );
    if (!confirmed || operationInFlight.current) return;

    operationInFlight.current = true;
    setRevokingId(key.id);
    setActionError(null);

    try {
      const response = await fetch(`/api/api-keys/${encodeURIComponent(key.id)}/revoke`, {
        method: "POST",
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok || !payload || typeof payload !== "object" || !("apiKey" in payload)) {
        setActionError(errorMessageFrom(payload));
        await loadKeys();
        return;
      }

      const revoked = payload.apiKey as ApiKeySummary;
      setKeys((current) => (current ?? []).map((item) => (item.id === revoked.id ? revoked : item)));
    } catch {
      setActionError(GENERIC_ERROR);
    } finally {
      operationInFlight.current = false;
      setRevokingId(null);
    }
  }

  const requestExample = `curl -X POST ${origin ?? ""}${CONTRACT_ENDPOINT_PATH} \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Idempotency-Key: $(uuidgen)" \\
  -d '{"text": "MASTER SERVICES AGREEMENT..."}'`;

  return (
    <>
      <h2 className={styles.panelTitle}>API Access</h2>
      <p className={styles.panelLead}>
        API access lets you use the Klaritee Focus contract engine programmatically.
      </p>

      <div className={styles.apiSection}>
        <h3 className={styles.apiHeading}>API keys</h3>

        <form className={styles.apiKeyRow} onSubmit={(event) => void handleGenerate(event)}>
          <input
            type="text"
            className={styles.codeInput}
            placeholder="Key name (e.g., Production, Staging)"
            aria-label="Key name"
            aria-invalid={showNameProblem}
            aria-describedby={showNameProblem ? "api-key-name-problem" : undefined}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={creating}
          />
          <button type="submit" className={styles.button} disabled={!canGenerate}>
            {creating ? "Generating…" : "Generate API key"}
          </button>
        </form>
        {showNameProblem && !nameCheck.ok ? (
          <p id="api-key-name-problem" className={styles.apiHint}>
            {describeApiKeyNameProblem(nameCheck.reason)}
          </p>
        ) : null}
        {actionError ? (
          <p className={styles.apiError} role="alert">
            {actionError}
          </p>
        ) : null}

        <div className={styles.apiReserved} aria-label="New API key" aria-live="polite">
          <p className={styles.apiReservedLabel}>New key</p>
          {newKey ? (
            <>
              <div className={styles.apiInlineRow}>
                <code className={styles.apiInlineCode}>{newKey}</code>
                <CopyButton text={newKey} label="Copy new API key" />
              </div>
              <p className={styles.apiReservedWarning}>
                Copy this key now. It will not be shown again and cannot be retrieved later.
              </p>
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => setNewKey(null)}
              >
                I have saved the key
              </button>
            </>
          ) : (
            <p className={styles.apiReservedText}>
              A newly generated secret key will appear here.
            </p>
          )}
        </div>

        <p className={styles.note}>
          A secret key is shown once, at the moment it is generated. Copy it and store it
          securely. It cannot be retrieved later.
        </p>

        <div className={styles.apiTableWrap}>
          <table className={styles.apiTable}>
            <thead>
              <tr>
                {KEY_COLUMNS.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
                <th scope="col">
                  <span className={styles.visuallyHidden}>Revoke</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {keys === null ? (
                <tr>
                  <td colSpan={KEY_COLUMNS.length + 1} className={styles.apiEmpty}>
                    {loadError ? (
                      <span role="alert">{loadError}</span>
                    ) : (
                      <span>Loading API keys…</span>
                    )}
                  </td>
                </tr>
              ) : keys.length === 0 ? (
                <tr>
                  <td colSpan={KEY_COLUMNS.length + 1} className={styles.apiEmpty}>
                    <strong>No API keys yet</strong>
                    <span>Keys you generate will be listed here, each with a Revoke action.</span>
                  </td>
                </tr>
              ) : (
                keys.map((key) => (
                  <tr key={key.id} className={key.status === "revoked" ? styles.apiRowRevoked : undefined}>
                    <td>{key.name}</td>
                    <td>
                      <code className={styles.apiKeyMask}>
                        {key.prefix}…{key.last4}
                      </code>
                    </td>
                    <td>{formatDate(key.createdAt, DATE_FORMAT)}</td>
                    <td>{key.lastUsedAt ? formatDate(key.lastUsedAt, DATE_TIME_FORMAT) : "Never"}</td>
                    <td>
                      {key.status === "active"
                        ? "Active"
                        : `Revoked${key.revokedAt ? ` ${formatDate(key.revokedAt, DATE_FORMAT)}` : ""}`}
                    </td>
                    <td className={styles.apiActionCell}>
                      {key.status === "active" ? (
                        <button
                          type="button"
                          className={styles.copyButton}
                          onClick={() => void handleRevoke(key)}
                          disabled={revokingId !== null}
                          aria-label={`Revoke ${key.name}`}
                        >
                          {revokingId === key.id ? "Revoking…" : "Revoke"}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {keys !== null && loadError ? (
          <p className={styles.apiError} role="alert">
            {loadError}
          </p>
        ) : null}
      </div>

      <div className={styles.apiSection}>
        <h3 className={styles.apiHeading}>Contract API</h3>

        <p className={styles.apiLabel}>Base URL</p>
        <div className={styles.apiInlineRow}>
          <code className={styles.apiInlineCode}>{origin ?? ""}</code>
          {origin ? <CopyButton text={origin} label="Copy base URL" /> : null}
        </div>

        <p className={styles.apiLabel}>Contract analysis</p>
        <div className={styles.apiInlineRow}>
          <code className={styles.apiInlineCode}>POST {CONTRACT_ENDPOINT_PATH}</code>
        </div>

        <p className={styles.apiLabel}>Request example</p>
        <div className={styles.apiCodeBlock}>
          <div className={styles.apiCodeBar}>
            <CopyButton text={requestExample} label="Copy request example" />
          </div>
          <pre>{requestExample}</pre>
        </div>
        <p className={styles.apiHint}>
          Send the contract as plain text in <code>text</code>. Replace YOUR_API_KEY with a key
          generated above, and use a new UUID as the Idempotency-Key for each new analysis.
        </p>
      </div>
    </>
  );
}
