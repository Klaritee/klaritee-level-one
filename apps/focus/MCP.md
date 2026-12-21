# Klaritee Focus MCP server

Klaritee Focus runs locally as a deterministic Model Context Protocol (MCP) server over stdio, giving AI agents an exact, repeatable foundation before they reason, route, or act on a contract.

Instead of feeding an entire agreement raw into a language model and hoping for consistent recall, your agent calls Focus first. Focus scans the contract locally against a frozen, hash-sealed registry of **1,967 legal terms (2,547 aliases across 21 categories)** and establishes ground truth: which registered terms appear, exact character offsets for every match, technical and plain-English definitions, why each term matters, nearby language worth inspecting, and SHA-256 cryptographic receipts sealing the full run. Your agent then pulls only the targeted evidence its task requires, keeping every downstream step fast, lean, and traceable to verifiable facts.

## Contents

1. [Run the server](#1-run-the-server)
2. [Agent workflow](#2-agent-workflow)
3. [Examples](#3-examples)
4. [Tools and schemas](#4-tools-and-schemas)
5. [Response size](#5-response-size)
6. [Analysis state](#6-analysis-state)
7. [Cursors](#7-cursors)
8. [Receipts, queryHash and pageHash](#8-receipts-queryhash-and-pagehash)
9. [Privacy and security](#9-privacy-and-security)
10. [Errors](#10-errors)
11. [Tests](#11-tests)
12. [FYI](#12-fyi)

## 1. Run the server

Requirements: Node.js 24 or newer, with Focus dependencies installed (`npm install` in `apps/focus`).

Build the server once, and rebuild after any change to the Focus source:

```bash
npm run build:mcp
```

This outputs the compiled server to `apps/focus/.mcp-build/` (a generated build directory kept out of version control).

Configure your MCP host to launch the compiled entry file directly with `node` using an absolute path, keeping `stdout` dedicated strictly to MCP protocol frames rather than `npm` wrapper output:

```json
{
  "mcpServers": {
    "klaritee-focus": {
      "command": "node",
      "args": ["/absolute/path/to/apps/focus/.mcp-build/mcp/server.js"],
      "env": {
        "KLARITEE_FOCUS_MCP_ALLOWED_ROOTS": "[\"/absolute/path/to/contracts\"]"
      }
    }
  }
}
```

`KLARITEE_FOCUS_MCP_ALLOWED_ROOTS` accepts a JSON array of existing absolute directory paths and scopes file analysis strictly to files inside those roots. When left unset, text analysis and every other tool run normally while file access stays off. On an invalid value, startup halts and logs a single fixed diagnostic line to `stderr` naming the failing rule and entry index while keeping raw environment values private.

| Variable value | File tools |
| --- | --- |
| Unset or blank | Disabled (`ALLOWED_ROOTS_NOT_CONFIGURED`) |
| Valid JSON array of existing absolute directories | Enabled strictly inside those directories |
| Any other value | Disabled (`ALLOWED_ROOTS_INVALID`) |

## 2. Agent workflow

1. **Analyze once.** Call `focus_analyze_contract_text` or `focus_analyze_contract_file` and keep the returned `analysisId`.
2. **Inspect the overview.** Review the SHA-256 receipts, total counts, per-category breakdown, and a preview of up to 20 recognized terms.
3. **Query selectively.** Call `focus_query_analysis` with targeted filters: `term_index` by category, `term_details` for up to 20 term IDs, or `occurrences` by term ID, category, or offset range.
4. **Page on demand.** Follow `nextCursor` only when additional items are needed — or when the user explicitly requests a full audit, complete export, or ledger reconstruction.
5. **Verify independently.** Call `focus_verify_receipt` whenever you want fresh recomputation directly against the original source.
6. **Release on completion.** Call `focus_release_analysis` to clear the analysis from connection memory.

Both the tool descriptions and `focus_get_capabilities` encode this same sequence so agents follow it natively without extra prompt scaffolding.

### Keeping agent context lean

Focus measures and bounds every payload in deterministic UTF-8 bytes rather than model-specific token counts, ensuring identical paging behavior across every model and host.

Context savings come from selective retrieval: starting with a compact structural overview and pulling only the categories, term IDs, or offset windows relevant to the task. Pagination keeps every individual turn compact and predictable, while targeted filters determine how much total evidence enters the model's context.

Measured on the repository fixture `tests/fixtures/contracts/saas-msa.txt` (32,198 bytes, 1,803 occurrences, 794 unique terms) as live `stdout` frames from the compiled server:

| Response | Bytes | Share of a single monolithic payload |
| --- | --- | --- |
| Single full response (complete ledger, groups, definitions, plus text copy) | 3,089,469 | 100% |
| Analysis overview | 10,138 | 0.33% |
| Selective workflow: overview, term index for three categories, details for three terms, their occurrences, release | 50,084 | 1.62% |
| Exhaustive traversal of every page across every view | 2,108,603 across 82 pages | 68% |

Every measurement above is reproduced by `mcp/tests/stdio.integration.test.ts`; figures vary with contract length and term density.

## 3. Examples

### Targeted query

Task: inspect how a contract handles indemnification.

```json
{ "name": "focus_analyze_contract_file",
  "arguments": { "path": "/absolute/path/to/contracts/msa.pdf" } }
```

Take `analysisId` from the overview and list indemnification terms:

```json
{ "name": "focus_query_analysis",
  "arguments": { "analysisId": "fa1_6843dc12...", "view": "term_index",
                 "categories": ["INDEMNIFICATION"] } }
```

Fetch the registered definitions for the relevant terms:

```json
{ "name": "focus_query_analysis",
  "arguments": { "analysisId": "fa1_6843dc12...", "view": "term_details",
                 "termIds": ["CS_TERM_INDEMNIFY", "CS_TERM_HOLD_HARMLESS"] } }
```

Pull exact occurrences with character offsets:

```json
{ "name": "focus_query_analysis",
  "arguments": { "analysisId": "fa1_6843dc12...", "view": "occurrences",
                 "termIds": ["CS_TERM_INDEMNIFY", "CS_TERM_HOLD_HARMLESS"] } }
```

Release connection memory when finished:

```json
{ "name": "focus_release_analysis", "arguments": { "analysisId": "fa1_6843dc12..." } }
```

Term IDs above are illustrative — always pass term IDs returned by the `term_index` view of the active analysis. Unrecognized IDs return `INVALID_TERM_ID`.

### Exhaustive audit

Use this pattern when the user requests a complete review, export, or ledger reconstruction:

1. Page through `term_index` with `maxItems: 100`, following `nextCursor` while `hasMore` is `true`.
2. Fetch `term_details` for the collected term IDs in batches of up to 20, following each `nextCursor`.
3. Page through `occurrences` with `maxItems: 100`, following `nextCursor` while `hasMore` is `true`.
4. Concatenate the occurrence pages in order to assemble the complete ledger in engine order; its SHA-256 digest over canonical JSON matches `occurrencesHash`.

Each subsequent page repeats the same filters alongside the new `cursor`, and the text block of every page ends with the exact next call.

## 4. Tools and schemas

Every tool declares read-only, non-destructive, idempotent, closed-world annotations (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`). `focus_release_analysis` affects only the active connection's transient memory.

Every successful call returns validated `structuredContent` matching the tool's strict output schema alongside a single compact text block formatted as clean lines rather than a duplicate JSON dump. Because some MCP hosts surface only the text block to the model, that text block carries both the bounded page evidence and the exact next call. Every response includes `schemaVersion: "focus-mcp/1"`.

Exact JSON Schemas are served live via `tools/list`, with strict input schemas that reject unrecognized fields.

### `focus_analyze_contract_text`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `text` | string | Required. Non-blank. Up to 8 MiB (8,388,608 bytes) as UTF-8 |

Output (the overview, shared by both analyze tools):

| Field | Content |
| --- | --- |
| `schemaVersion` | `"focus-mcp/1"` |
| `analysisId` | `fa1_` followed by `deterministicOutputHash` |
| `registry` | `{ registryName, registryVersion }`, e.g. `crane-shoree-legal-terms`, `1.0.0` |
| `receipts` | `{ inputHash, registryHash, occurrencesHash, deterministicOutputHash }` |
| `counts` | `{ occurrenceCount, uniqueTermCount, categoryCounts[] }`. Each category entry is `{ category, termCount, occurrenceCount }` in registry category order for present categories |
| `termIndexPreview` | `{ items[], totalTerms, hasMore }`. Up to 20 term-index items |
| `availableViews` | `["term_index", "term_details", "occurrences"]` |
| `nextStep` | `{ tool: "focus_query_analysis", instructions }` |

The overview stays lightweight and structural — receipts, counts, category totals, and a 20-term preview — leaving definitions and occurrence records on demand through `focus_query_analysis`.

### `focus_analyze_contract_file`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `path` | string | Required. Absolute path to one `.pdf`, `.docx`, `.txt`, or `.md` file, up to 10 MB, inside an allowed root |

Output: returns the same structural overview as `focus_analyze_contract_text`, computed over the extracted text while keeping file paths, filenames, and raw contract text private. Offsets map directly to the extracted text. Extraction uses the same shared module as the Focus upload route: PDF via `unpdf`, DOCX via `mammoth`, and TXT/MD as trimmed UTF-8.

### `focus_query_analysis`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `analysisId` | string | Required. `fa1_` followed by 64 lowercase hexadecimal characters |
| `view` | string | Required. `term_index`, `term_details`, or `occurrences` |
| `termIds` | string[] | Optional. De-duplicated, up to 20 IDs recognized in this analysis. Required for `term_details` |
| `categories` | string[] | Optional. Registry category IDs (`term_index` and `occurrences` views) |
| `offsetStart` | integer | Optional. `0` or greater (`occurrences` view). Keeps occurrences with `startOffset >= offsetStart` |
| `offsetEnd` | integer | Optional. `0` or greater, `>= offsetStart` (`occurrences` view). Keeps occurrences with `endOffset <= offsetEnd` |
| `cursor` | string | Optional. `nextCursor` returned by the preceding page of the same query |
| `maxItems` | integer | Optional. `1` to `100` (default `25`). Caps items per page within the 16 KiB byte target |

Each view enforces its supported filters strictly and returns `FILTER_NOT_SUPPORTED_FOR_VIEW` for inapplicable parameters.

Views:

| View | Item fields | Order |
| --- | --- | --- |
| `term_index` | `termId, canonicalTerm, category, occurrenceCount, firstStartOffset` | Order of first appearance: `firstStartOffset`, then `canonicalTerm`, then `termId`. Defined once in `src/craneShoree/presentation/termOrder.ts` and shared with the Focus API's term groups; the MCP index builds directly from the ledger |
| `term_details` | `term_index` fields plus `technicalDefinition, plainDefinition, whyItMatters, inspectNearby` from the registry, once per term | Canonical `term_index` order regardless of requested ID order |
| `occurrences` | `occurrenceId, termId, canonicalTerm, matchedText, category, startOffset, endOffset, aliasId, matchPriority` | Engine ledger order |

Offsets are UTF-16 code-unit offsets into the analyzed text (exclusive end), matching the engine output directly.

Output:

| Field | Content |
| --- | --- |
| `schemaVersion`, `analysisId`, `view` | Identity of the page |
| `receipts` | All four SHA-256 receipts of the complete analysis |
| `query` | `{ filters, queryHash }`. `filters` holds the normalized active filters |
| `page` | `{ startIndex, itemCount, totalMatchingItems, hasMore, nextCursor?, payloadBytes, pageHash }`. `nextCursor` appears when `hasMore` is `true` |
| `items` | The items on this page |

Filter normalization makes query identity canonical: `termIds` are de-duplicated and sorted by UTF-16 code unit, and `categories` are de-duplicated and ordered by the registry so identical requests always yield the same `queryHash`.

### `focus_verify_receipt`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `source` | object | Required. Either `{ "kind": "text", "text": "..." }` or `{ "kind": "file", "path": "..." }`. File sources pass through the same path security and extraction pipeline as `focus_analyze_contract_file` |
| `expected` | object | Required. `{ inputHash, registryHash, occurrencesHash, deterministicOutputHash }`, each 64 lowercase hexadecimal characters |

Output: `{ schemaVersion, verified, checks[], registry }`. `checks` contains one `{ field, expected, actual, match }` entry per receipt field, recomputed fresh by running the engine directly on the source. `verified` is `true` when all four digests match. Every verification executes independently against the source rather than consulting cached session state.

### `focus_release_analysis`

Input: `{ analysisId }`.

Output: `{ schemaVersion, analysisId, released: true, code: "ANALYSIS_RELEASED" }`. The response is uniform and idempotent regardless of prior state, removing any in-memory entry for that `analysisId` on the active connection.

### `focus_get_capabilities`

Input: `{}`.

Output: machine-readable server metadata covering server name and version, purpose, version authority, live registry identity, hashes and counts, workflow steps, tool catalog, query views, input limits, allowed-roots status, page and response ceilings, analysis-state policy, receipt and page-hash semantics, determinism guarantees, and scope boundaries. Every figure is read dynamically from the live registry and enforcing constants.

## 5. Response size

Evidence is delivered in bounded, byte-measured pages sized for predictable agent consumption, while input processing runs within explicit file, text, and runtime ceilings.

Pages are bounded by UTF-8 byte size in addition to item count so variable-length definitions and matched passages stay predictable across every contract.

| Limit | Value |
| --- | --- |
| Term-index preview in overview | 20 items |
| Page items (default / maximum) | 25 / 100 |
| Page byte target | 16 KiB (16,384 bytes) |
| Page byte ceiling | 48 KiB (49,152 bytes) |
| Complete response ceiling | 128 KiB (131,072 bytes) |
| `termIds` per request (any view) | 20 |

Before appending each item, the server serializes and measures the candidate page payload (canonical JSON of the structured page excluding `payloadBytes`). Pages stop before crossing the 16 KiB target; a single item above 16 KiB is returned solo if it fits within the 48 KiB ceiling. Every item is returned intact without truncation, and any single item exceeding 48 KiB returns `ITEM_TOO_LARGE`. Complete results exceeding 128 KiB (including a 1,024-byte JSON-RPC envelope reserve) return `RESPONSE_TOO_LARGE`.

On the repository fixture, the largest page measured 16,380 bytes of payload, the largest single `term_details` item page measured 1,671 bytes, and the largest `stdout` frame during an exhaustive traversal measured 28,149 bytes.

## 6. Analysis state

Each analysis stays in connection-scoped memory so an agent can execute multiple targeted queries from a single contract submission.

| Property | Behavior |
| --- | --- |
| Scope | Isolated to one MCP connection; addressable solely by `analysisId` |
| Retained in memory | Receipts, counts, category counts, ordered occurrence ledger, compact term index (raw contract text, file paths, filenames, grouped views, and rendered responses are omitted) |
| Capacity | Up to 4 concurrent analyses per connection (LRU eviction on the 5th) |
| Idle expiry | 30 minutes since last access, enforced on each call and via a 1-minute background sweep |
| Re-analyzing identical input | Produces the same `analysisId` and refreshes the entry in place |
| Lifecycle cleanup | Cleared on `focus_release_analysis`, connection close, `SIGINT`, or `SIGTERM` |
| Persistence | Ephemeral in-memory storage only — zero disk writes, zero network traffic, zero log output |

Once the engine finishes, the store extracts the structural fields and copies each `matchedText` into an independent string before releasing the engine output and submitted text immediately (subject to standard JavaScript runtime garbage collection).

### Recovering from `ANALYSIS_NOT_AVAILABLE`

`ANALYSIS_NOT_AVAILABLE` indicates that the requested `analysisId` has been released, expired, evicted, or belongs to another session. Re-run the analyze tool with the same contract input: identical input always yields the exact same `analysisId`, making existing cursors usable again immediately.

## 7. Cursors

A cursor is the `base64url` encoding of the canonical JSON `{ v, analysisId, view, queryHash, next, checksum }`, where `checksum` is the SHA-256 digest of the canonical JSON of the first five fields.

- **Deterministic:** the same page of the same query always produces the exact same cursor.
- **Content-free:** carries only a receipt-derived ID, view name, query hash, offset index, and integrity checksum.
- **Query-bound:** tied to one analysis, one view, and one normalized filter set, while letting `maxItems` vary between pages.
- **Integrity-checked:** the checksum catches corruption and accidental edits within queries the caller is already authorized to execute.
- **Change-isolated:** any contract edit yields a new `analysisId`, cleanly isolating cursors to the exact analysis that produced them.

Cursor validation runs in fixed order after verifying active analysis availability (`ANALYSIS_NOT_AVAILABLE`): `CURSOR_MALFORMED`, `CURSOR_VERSION_UNSUPPORTED`, `CURSOR_ANALYSIS_MISMATCH`, `CURSOR_QUERY_MISMATCH`, `CURSOR_OUT_OF_RANGE`.

## 8. Receipts, queryHash and pageHash

| Hash | Computed over |
| --- | --- |
| `inputHash` | SHA-256 of the analyzed text as UTF-8 |
| `registryHash` | SHA-256 of the registry's canonical matching surface |
| `occurrencesHash` | SHA-256 of the canonical JSON of the complete ordered occurrence ledger |
| `deterministicOutputHash` | SHA-256 of the canonical JSON of `inputHash`, `registryHash`, `occurrencesHash`, `occurrenceCount`, and `uniqueTermCount` |
| `queryHash` | SHA-256 of the canonical JSON of `schemaVersion`, `analysisId`, `view`, and normalized `filters` (independent of `cursor` and `maxItems`) |
| `pageHash` | SHA-256 of the canonical JSON of `schemaVersion`, `analysisId`, `view`, `filters`, `startIndex`, `itemCount`, `totalMatchingItems`, `items`, and `nextCursor` when present |

The four core receipts match the values produced by `POST /api/analyze/contract` byte for byte. Canonical JSON sorts object keys recursively at every level while preserving array order.

What each digest proves:

- `deterministicOutputHash` seals the complete engine result.
- `pageHash` verifies that an individual page payload matches its digest.
- **Full end-to-end verification:** either call `focus_verify_receipt` directly against the source, or reassemble every page of the `occurrences` view in order and confirm that the SHA-256 of the canonical JSON ledger equals `occurrencesHash` and combines with `inputHash` and `registryHash` to reproduce `deterministicOutputHash`.

## 9. Privacy and security

- **100% local execution:** analysis, text extraction, querying, and receipt verification run strictly on your machine with zero outbound network calls.
- **Clean protocol transport:** `stdout` carries exclusively MCP protocol frames; console methods are silenced before analysis modules load so library warnings stay off the wire.
- **Confidential diagnostics:** `stderr` emits only fixed-format operational records (event name, error class or code, and fixed context), keeping contract text, extracted text, file paths, filenames, environment values, and tool arguments out of logs.
- **Zero content echo:** tool responses return structured term evidence and fixed refusal messages without echoing submitted contract text, paths, or filenames.
- **Strict file sandboxing:** file tools accept absolute paths to regular files resolved via `realpath` inside configured allowed roots — one file per call, validated by real extension — blocking path traversal, symlink escapes, directories, devices, FIFOs, sockets, URLs, device paths, globs, and NUL bytes.
- **Connection-isolated memory:** analyses stay private to their owning connection with uniform responses for unavailable IDs.

## 10. Errors

Successful tool calls return structured payloads. Tool refusals return `isError: true` with a single text block containing one fixed-format line:

```text
Error <CODE>: <message>
```

For example: `Error INVALID_OFFSET_RANGE: offsetStart must be less than or equal to offsetEnd.`

Refusals omit `structuredContent` to stay compliant with MCP clients and MCP Inspector, which validate `structuredContent` strictly against the success output schema. Clients should parse the machine-stable error code from the text line.

Every refusal message is fixed static text, keeping submitted text, extracted text, paths, filenames, environment values, stack traces, and internal exceptions out of tool output. Unexpected engine exceptions return the fixed `ENGINE_FAILURE` line while logging only the error class and code to `stderr`. Malformed arguments failing the input JSON Schema are rejected directly by the MCP SDK before Focus executes.

| Code | Meaning |
| --- | --- |
| `TEXT_REQUIRED` | Submitted text is empty or whitespace-only |
| `INPUT_TOO_LARGE` | Text exceeds 8 MiB as UTF-8 |
| `ALLOWED_ROOTS_NOT_CONFIGURED`, `ALLOWED_ROOTS_INVALID` | Allowed roots unset or invalid |
| `PATH_NOT_ABSOLUTE`, `PATH_FORM_REJECTED`, `PATH_OUTSIDE_ALLOWED_ROOTS` | Relative path, disallowed path form, or path outside allowed roots |
| `FILE_NOT_FOUND`, `NOT_A_REGULAR_FILE`, `FILE_UNREADABLE` | File missing, irregular file type, or unreadable |
| `FILE_TOO_LARGE`, `EMPTY_FILE`, `UNSUPPORTED_FILE_TYPE`, `LEGACY_DOC_UNSUPPORTED` | File exceeds 10 MB, empty, or unsupported format |
| `PDF_PARSE_FAILED`, `PDF_NO_TEXT`, `DOCX_PARSE_FAILED`, `DOCX_NO_TEXT`, `EXTRACTION_FAILED` | Text extraction failed or produced empty text |
| `ENGINE_FAILURE` | Engine execution error |
| `ANALYSIS_NOT_AVAILABLE` | Analysis unavailable in this connection's memory; re-run the analyze tool |
| `TERM_IDS_REQUIRED`, `INVALID_TERM_ID`, `TOO_MANY_TERM_IDS` | Missing `termIds` for `term_details`, unrecognized ID for this analysis, or more than 20 IDs |
| `FILTER_NOT_SUPPORTED_FOR_VIEW`, `INVALID_OFFSET_RANGE` | Inapplicable filter for the chosen view, or `offsetStart` greater than `offsetEnd` |
| `CURSOR_MALFORMED`, `CURSOR_VERSION_UNSUPPORTED`, `CURSOR_ANALYSIS_MISMATCH`, `CURSOR_QUERY_MISMATCH`, `CURSOR_OUT_OF_RANGE` | Cursor incompatible with the request |
| `ITEM_TOO_LARGE`, `RESPONSE_TOO_LARGE` | Single item or complete response exceeds its byte ceiling |

## 11. Tests

```bash
npm run test:mcp
```

Compiles the server and its test suite into `.mcp-build/` and runs all 135 MCP tests. Running `npm test` executes the full Focus suite followed by the MCP suite. Coverage includes document extraction, path security, all six tool contracts, byte-bounded pagination, targeted retrieval, cursor validation, query and page hashes, analysis lifecycle and LRU/TTL eviction, full ledger reconstruction parity against the engine and HTTP API, and live `stdio` integration with the official MCP client (including byte measurements, protocol-only `stdout`, `stderr` confidentiality, graceful shutdown, and a network-deny check).

## 12. FYI

A few quick scope notes to keep in mind when wiring Focus into an agent pipeline:

- **Engineering evidence, not legal advice:** Focus delivers deterministic term recognition, exact document offsets, registry definitions, and SHA-256 receipts. Risk scoring, severity ratings, approve/reject verdicts, negotiation recommendations, and legal conclusions stay in your own rules, workflow, or qualified counsel.
- **Zero-AI runtime:** Every stage — extraction, matching, querying, and receipt verification — runs deterministically without a language model or outbound network traffic.
- **Document formats:** PDF files require an embedded text layer (no OCR on scanned images). Legacy `.doc` files should be saved as `.docx`. File analysis handles one regular file per call inside configured allowed roots.
- **Ephemeral session state:** Analyses live strictly in connection memory and reset when a connection closes or the server restarts. Responses carry exact `matchedText` per occurrence while omitting full raw contract text.
- **Verification granularity:** Each page includes a `pageHash` for payload integrity and repeats the four analysis receipts; full cryptographic ledger proof comes from `focus_verify_receipt` or reassembling the complete `occurrences` view rather than per-page Merkle proofs.
