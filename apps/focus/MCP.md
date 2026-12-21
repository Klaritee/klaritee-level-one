# Klaritee Focus MCP server

Klaritee Focus runs as a local Model Context Protocol (MCP) server over stdio. It gives an agent a
deterministic first step. The agent calls Focus before it reasons, recommends, routes, decides or
acts on a contract. Focus establishes which registered legal terms are present, where every
occurrence is, what the registry says each term means, and SHA-256 receipts for the result. The
agent then retrieves only the evidence its task needs, so whatever it does next stays traceable to
that deterministic basis.

Focus does not make the downstream decision. It does not rate severity or risk, judge a contract
safe or unsafe, approve or reject, recommend negotiation or remediation, or give legal conclusions
or legal advice. Term recognition is not a legal conclusion. No language model runs anywhere in
Focus.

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
11. [Limits and limitations](#11-limits-and-limitations)
12. [Tests](#12-tests)

## 1. Run the server

Requirements: Node.js 24 or newer, and the Focus dependencies installed (`npm install` in
`apps/focus`).

Build the server once, and again after any change to the Focus source:

```bash
npm run build:mcp
```

This writes the compiled server to `apps/focus/.mcp-build/`. The folder is generated and is not
committed.

An MCP host starts the server itself. Point the host at Node and the compiled entry file. Use an
absolute path. Start the server with `node` directly, never through `npm`, because npm writes its
own text to stdout and stdout belongs to the protocol.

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

`KLARITEE_FOCUS_MCP_ALLOWED_ROOTS` is a JSON array of absolute directory paths. File analysis reads
only files inside these directories. Leave it unset and file analysis is refused while every other
tool works. An invalid value is refused at startup. The server then writes one fixed line to stderr
naming the rule that failed and the index of the failing entry, never the value itself.

| Variable value | File tools |
| --- | --- |
| Unset or blank | Refused with `ALLOWED_ROOTS_NOT_CONFIGURED` |
| Valid JSON array of existing absolute directories | Allowed inside those directories |
| Anything else | Refused with `ALLOWED_ROOTS_INVALID` |

## 2. Agent workflow

1. **Analyze once.** Call `focus_analyze_contract_text` or `focus_analyze_contract_file`. Keep the
   `analysisId`.
2. **Read the overview.** It holds the receipts, the counts, the count per category and a preview
   of at most 20 recognized terms.
3. **Query only what the task needs.** Call `focus_query_analysis` with filters: `term_index` by
   category, `term_details` for up to 20 term ids, `occurrences` by term id, category or offset
   range.
4. **Follow `nextCursor` only when the task needs more.** Do not enumerate every page unless the
   user asks for a full audit, a complete export or a reconstruction.
5. **Verify when independent verification is needed.** `focus_verify_receipt` reruns the engine on
   the source.
6. **Release when done.** `focus_release_analysis` removes the analysis from memory.

The tool descriptions and `focus_get_capabilities` state this same sequence, so an agent can follow
it without extra prompting.

### What saves context, and what does not

Responses are measured in UTF-8 bytes. Focus does not count model tokens, because tokenization
differs between models and hosts.

Pagination alone does not reduce what reaches the model. An agent that requests every page receives
nearly the whole analysis. Context is saved because the normal workflow asks only for the evidence
the task needs.

Measured on the repository fixture `tests/fixtures/contracts/saas-msa.txt` (32,198 bytes, 1,803
occurrences, 794 unique terms), as real stdout lines of the compiled server:

| Response | Bytes | Share of the single full response |
| --- | --- | --- |
| Single full response (the withdrawn design: complete ledger, groups, definitions, plus a text copy) | 3,089,469 | 100% |
| Analysis overview | 10,138 | 0.33% |
| Selective workflow: overview, term index for three categories, details for three terms, their occurrences, release | 50,084 | 1.62% |
| Exhaustive traversal of every page of every view | 2,108,603 in 82 pages | 68% |

Each figure is reproduced by `mcp/tests/stdio.integration.test.ts`. Different contracts give
different figures.

## 3. Examples

### Targeted query

Task: check how the contract handles indemnification.

```json
{ "name": "focus_analyze_contract_file",
  "arguments": { "path": "/absolute/path/to/contracts/msa.pdf" } }
```

Take `analysisId` from the overview. List the indemnification terms:

```json
{ "name": "focus_query_analysis",
  "arguments": { "analysisId": "fa1_6843dc12...", "view": "term_index",
                 "categories": ["INDEMNIFICATION"] } }
```

Read the registered definitions of the terms that matter:

```json
{ "name": "focus_query_analysis",
  "arguments": { "analysisId": "fa1_6843dc12...", "view": "term_details",
                 "termIds": ["CS_TERM_INDEMNIFY", "CS_TERM_HOLD_HARMLESS"] } }
```

Get their exact occurrences with offsets:

```json
{ "name": "focus_query_analysis",
  "arguments": { "analysisId": "fa1_6843dc12...", "view": "occurrences",
                 "termIds": ["CS_TERM_INDEMNIFY", "CS_TERM_HOLD_HARMLESS"] } }
```

Release:

```json
{ "name": "focus_release_analysis", "arguments": { "analysisId": "fa1_6843dc12..." } }
```

Term ids shown here are examples. Always take term ids from the `term_index` view of the same
analysis. A term id that the analysis did not recognize is refused with `INVALID_TERM_ID`.

### Exhaustive audit

Use this only when the user asks for a complete review or export.

1. Page through `term_index` with `maxItems: 100`, following `nextCursor` until `hasMore` is false.
2. Request `term_details` for the term ids in chunks of 20, following each `nextCursor`.
3. Page through `occurrences` with `maxItems: 100`, following `nextCursor` until `hasMore` is false.
4. Concatenate the occurrence pages in order. That is the complete ledger in engine order. Its
   SHA-256 over canonical JSON equals `occurrencesHash`.

Every page of a query repeats the same filters with a new `cursor`. The text block of each page
ends with the exact next call.

## 4. Tools and schemas

Every tool is read-only, non-destructive, idempotent and closed-world (`readOnlyHint: true`,
`destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`). `focus_release_analysis`
changes only this connection's transient memory.

Every success returns `structuredContent`, validated against the tool's strict output schema, and
one text block. The text block is a compact line rendering of the same bounded result, never a
second JSON copy. Some hosts show the model only the text block, so it carries the page evidence
and the next call. Every result carries `schemaVersion: "focus-mcp/1"`.

The exact JSON Schemas are the ones the server returns from `tools/list`. Input schemas reject
unknown fields.

### `focus_analyze_contract_text`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `text` | string | Required. Non-blank. At most 8 MiB (8,388,608 bytes) as UTF-8 |

Output (the overview, identical for both analyze tools):

| Field | Content |
| --- | --- |
| `schemaVersion` | `"focus-mcp/1"` |
| `analysisId` | `fa1_` followed by `deterministicOutputHash` |
| `registry` | `{ registryName, registryVersion }`, for example `crane-shoree-legal-terms`, `1.0.0` |
| `receipts` | `{ inputHash, registryHash, occurrencesHash, deterministicOutputHash }` |
| `counts` | `{ occurrenceCount, uniqueTermCount, categoryCounts[] }`. Each category entry is `{ category, termCount, occurrenceCount }`, in registry category order, present categories only |
| `termIndexPreview` | `{ items[], totalTerms, hasMore }`. At most 20 term-index items |
| `availableViews` | `["term_index", "term_details", "occurrences"]` |
| `nextStep` | `{ tool: "focus_query_analysis", instructions }` |

The overview never contains the analyzed text, the occurrence ledger, definitions or grouped
results.

### `focus_analyze_contract_file`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `path` | string | Required. Absolute path to one `.pdf`, `.docx`, `.txt` or `.md` file, at most 10 MB, inside an allowed root |

Output: the same overview as `focus_analyze_contract_text`, computed over the extracted text. No
path, filename, extracted text or file information is returned. Offsets refer to the extracted
text. Extraction is the same module the Focus upload route uses: PDF through `unpdf`, DOCX through
`mammoth`, TXT and MD as UTF-8, trimmed.

### `focus_query_analysis`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `analysisId` | string | Required. `fa1_` plus 64 lowercase hexadecimal characters |
| `view` | string | Required. `term_index`, `term_details` or `occurrences` |
| `termIds` | string[] | Optional. Duplicates removed, then at most 20. Each must be recognized in this analysis. Required for `term_details` |
| `categories` | string[] | Optional. Registry category ids. `term_index` and `occurrences` only |
| `offsetStart` | integer | Optional. 0 or more. `occurrences` only. Keeps occurrences with `startOffset >= offsetStart` |
| `offsetEnd` | integer | Optional. 0 or more, not below `offsetStart`. `occurrences` only. Keeps occurrences with `endOffset <= offsetEnd` |
| `cursor` | string | Optional. `nextCursor` from the previous page of the same query |
| `maxItems` | integer | Optional. 1 to 100. Default 25. Can make a page smaller, never larger than the byte target |

A filter the view does not support is refused with `FILTER_NOT_SUPPORTED_FOR_VIEW`. It is never
ignored.

Views:

| View | Item fields | Order |
| --- | --- | --- |
| `term_index` | `termId, canonicalTerm, category, occurrenceCount, firstStartOffset` | First appearance: `firstStartOffset`, then `canonicalTerm`, then `termId`. The rule is defined once in `src/craneShoree/presentation/termOrder.ts` and shared with the Focus API's term groups. The MCP index is built from the ledger without building groups |
| `term_details` | the `term_index` fields plus `technicalDefinition, plainDefinition, whyItMatters, inspectNearby` from the registry, once per term | Term-index order, whatever order the ids were requested in |
| `occurrences` | `occurrenceId, termId, canonicalTerm, matchedText, category, startOffset, endOffset, aliasId, matchPriority` | The engine's ledger order |

Offsets are UTF-16 code-unit offsets into the analyzed text, exclusive at the end, exactly as the
engine produces them.

Output:

| Field | Content |
| --- | --- |
| `schemaVersion`, `analysisId`, `view` | Identity of the page |
| `receipts` | The four receipts of the complete analysis, on every page |
| `query` | `{ filters, queryHash }`. `filters` is the normalized filter set. Absent filters are omitted |
| `page` | `{ startIndex, itemCount, totalMatchingItems, hasMore, nextCursor?, payloadBytes, pageHash }`. `nextCursor` is present only when `hasMore` is true |
| `items` | The items of this page |

Normalization: `termIds` are de-duplicated and sorted by UTF-16 code unit. `categories` are
de-duplicated and put in registry order. The same request therefore always has the same identity.

### `focus_verify_receipt`

Input:

| Field | Type | Rule |
| --- | --- | --- |
| `source` | object | Required. Either `{ "kind": "text", "text": "..." }` or `{ "kind": "file", "path": "..." }`. The file form goes through the same path security and extraction as `focus_analyze_contract_file` |
| `expected` | object | Required. `{ inputHash, registryHash, occurrencesHash, deterministicOutputHash }`, each 64 lowercase hexadecimal characters |

Output: `{ schemaVersion, verified, checks[], registry }`. `checks` has one entry per receipt field:
`{ field, expected, actual, match }`. `actual` is recomputed by running the engine on the source.
`verified` is true only when all four match. Stored analyses are never consulted, so a stored
analysis is never called verified because its hashes equal the expected ones.

### `focus_release_analysis`

Input: `{ analysisId }`.

Output: `{ schemaVersion, analysisId, released: true, code: "ANALYSIS_RELEASED" }`. The result is
the same whether the analysis existed, was already released or never existed, so repeating the
call is safe and reveals nothing about other analyses. After the call no state for that id remains
on this connection.

### `focus_get_capabilities`

Input: `{}`.

Output: server name and version, purpose, version authority, registry identity, hashes and counts,
the workflow, the tools, the query views, input limits, allowed-roots status, page and response
ceilings, analysis-state policy, receipt and page-hash meanings, proof limits, the context-use
statement, determinism guarantees, what Focus provides and what it does not provide, and
limitations. Every limit is read from the constant that enforces it.

## 5. Response size

The MCP response no longer grows as one monolithic result. Evidence is retrieved through bounded
pages, while input processing remains subject to documented file, text and runtime-resource limits.
A file can still be refused or fail to extract, and a very large input still needs memory and time
to analyze.

Pages are measured in bytes, not only counted in items, because definitions and matched text vary
in length.

| Limit | Value |
| --- | --- |
| Term-index preview in the overview | 20 items |
| Page items, default and maximum | 25 and 100 |
| Page byte target | 16 KiB (16,384 bytes) |
| Page byte ceiling | 48 KiB (49,152 bytes) |
| Complete response ceiling | 128 KiB (131,072 bytes) |
| `termIds` per request, any view | 20 |

The page payload is the canonical JSON of the complete structured page without its own
`payloadBytes` field. Before each item is added, the proposed page is serialized and measured. A
page stops before it would pass the 16 KiB target. One item larger than the target is returned
alone if the page still fits the 48 KiB ceiling. An item that does not fit is refused with
`ITEM_TOO_LARGE`. Nothing is ever truncated. A complete result that could pass 128 KiB, counting a
1,024-byte reserve for the JSON-RPC envelope, is refused with `RESPONSE_TOO_LARGE`.

On the repository fixture the largest page measured 16,380 bytes of payload, the largest single
`term_details` item page 1,671 bytes, and the largest stdout line of an exhaustive traversal 28,149
bytes.

## 6. Analysis state

An analysis is kept in memory so the agent does not resend the contract for every page.

| Property | Rule |
| --- | --- |
| Scope | One MCP connection. Another connection cannot see it. There is no way to list analyses |
| Kept | Receipts, counts, category counts, the ordered occurrence ledger, the compact term index |
| Not kept | The analyzed text, grouped results, file paths, filenames, rendered responses |
| Capacity | 4 analyses. A fifth evicts the least recently used |
| Idle expiry | 30 minutes since last use, checked on every call and by a background sweep every minute |
| Same input again | Same `analysisId`. The entry is refreshed, not duplicated |
| Cleared | On `focus_release_analysis`, when the connection closes, and on SIGINT or SIGTERM |
| Persistence | None. Nothing is written to disk, sent over a network or logged. Nothing survives a restart |

After the engine finishes, the stored values are copied out of its result and the result is
dropped. Each `matchedText` is copied into an independent string, so no stored value keeps the
analyzed text alive. JavaScript offers no secure erasure of memory, and none is claimed. The text
is not intentionally retained after the analysis is built.

### Recovering from `ANALYSIS_NOT_AVAILABLE`

The same error covers an analysis that was released, expired, evicted, or never created on this
connection. Run the analyze tool again with the same input. The same input always produces the same
`analysisId`, so cursors from before remain usable once the analysis is back.

## 7. Cursors

A cursor is `base64url` of the canonical JSON
`{ v, analysisId, view, queryHash, next, checksum }`, where `checksum` is the SHA-256 of the
canonical JSON of the other five fields.

- It is deterministic. The same page of the same query always gives the same cursor.
- It holds no contract content: only a receipt hash, a view name, a query hash and an index.
- It is bound to one analysis, one view and one normalized filter set. `maxItems` may change between
  pages.
- The checksum detects corruption and accidental edits. It is not a signature and authenticates
  nothing. That is acceptable because a cursor only selects a start position inside a query the
  caller may already run.
- A new contract, or a changed one, has a new `analysisId`, so old cursors do not apply to it.

Cursor refusals are checked in this order: `CURSOR_MALFORMED`, `CURSOR_VERSION_UNSUPPORTED`,
`CURSOR_ANALYSIS_MISMATCH`, `CURSOR_QUERY_MISMATCH`, `CURSOR_OUT_OF_RANGE`. An analysis that is no
longer in memory returns `ANALYSIS_NOT_AVAILABLE` before the cursor is read.

## 8. Receipts, queryHash and pageHash

| Hash | Computed over |
| --- | --- |
| `inputHash` | SHA-256 of the analyzed text as UTF-8 |
| `registryHash` | SHA-256 of the registry's canonical matching surface |
| `occurrencesHash` | SHA-256 of the canonical JSON of the complete ordered occurrence ledger |
| `deterministicOutputHash` | SHA-256 of the canonical JSON of `inputHash`, `registryHash`, `occurrencesHash`, `occurrenceCount`, `uniqueTermCount` |
| `queryHash` | SHA-256 of the canonical JSON of `schemaVersion`, `analysisId`, `view` and the normalized `filters`. No cursor, no `maxItems` |
| `pageHash` | SHA-256 of the canonical JSON of `schemaVersion`, `analysisId`, `view`, `filters`, `startIndex`, `itemCount`, `totalMatchingItems`, `items` and `nextCursor` when present |

The four receipts are the engine's own values, the same values `POST /api/analyze/contract`
returns. Canonical JSON sorts object keys at every level and keeps array order.

What each proof covers:

- `deterministicOutputHash` identifies the complete engine result.
- `pageHash` proves only that a page payload is unchanged relative to that hash.
- Repeating the complete-analysis receipts on every page does not, by itself, prove that an isolated
  page belongs to that analysis.
- There is no Merkle tree, no per-page membership proof and no signed pagination manifest.

Full verification needs one of two things. Either rerun the engine on the source with
`focus_verify_receipt`, or reassemble every page of the `occurrences` view and recompute: the
SHA-256 of the canonical JSON of the reassembled ledger must equal `occurrencesHash`, and with
`inputHash` and `registryHash` it reproduces `deterministicOutputHash`.

## 9. Privacy and security

- No network call is made. Analysis, extraction, retrieval and verification run on this computer.
- stdout carries only MCP protocol messages. Every console method is silenced before any analysis
  code loads, so a library warning cannot reach the protocol channel.
- stderr carries only fixed-format operational lines: an event name, an error class or code, and
  fixed context. Never contract text, extracted text, paths, filenames, environment values or tool
  arguments.
- No response returns the analyzed text, a path or a filename. Refusal messages are fixed text and
  never quote the request.
- File access: absolute paths only, resolved to their real path and required to lie inside an
  allowed root. Traversal, symlink escape, directories, devices, FIFOs, sockets, URLs, device paths,
  glob patterns and NUL characters are refused. The file type comes from the real file's extension.
  One file per call.
- Analyses are per connection and never listed. Unknown, released and expired ids return the same
  error.

## 10. Errors

Successful results are structured. Tool errors use a stable text form, because clients need it to
stay compatible.

A refusal returns `isError: true` and exactly one text block holding exactly one line of the fixed
form `Error <CODE>: <message>`, for example
`Error ANALYSIS_NOT_AVAILABLE: This analysis is not available on this connection. ...`. A refusal
carries no `structuredContent`. The MCP specification requires structured content to match the
tool's output schema, and MCP Inspector rejects a refusal that carries structured content. Read the
code from the text line. Codes are machine-stable and are part of this contract.

Every message is fixed text. A message never contains the submitted text, extracted text, a path, a
filename, an environment value, a stack trace or an internal exception message. When the engine
throws, the result is the fixed `ENGINE_FAILURE` line, and the server records only the error's class
and code on stderr.

Malformed arguments that fail the input schema are refused by the MCP SDK before any Focus code
runs. The SDK writes that refusal's text.

| Code | When |
| --- | --- |
| `TEXT_REQUIRED` | The text is empty or only whitespace |
| `INPUT_TOO_LARGE` | The text is over 8 MiB as UTF-8 |
| `ALLOWED_ROOTS_NOT_CONFIGURED`, `ALLOWED_ROOTS_INVALID` | File access is not configured, or the configuration is invalid |
| `PATH_NOT_ABSOLUTE`, `PATH_FORM_REJECTED`, `PATH_OUTSIDE_ALLOWED_ROOTS` | The path is relative, in a refused form, or outside the allowed roots |
| `FILE_NOT_FOUND`, `NOT_A_REGULAR_FILE`, `FILE_UNREADABLE` | The file is missing, is not a regular file, or cannot be read |
| `FILE_TOO_LARGE`, `EMPTY_FILE`, `UNSUPPORTED_FILE_TYPE`, `LEGACY_DOC_UNSUPPORTED` | The file is over 10 MB, empty, or of a type Focus does not read |
| `PDF_PARSE_FAILED`, `PDF_NO_TEXT`, `DOCX_PARSE_FAILED`, `DOCX_NO_TEXT`, `EXTRACTION_FAILED` | Text could not be extracted |
| `ENGINE_FAILURE` | The engine failed |
| `ANALYSIS_NOT_AVAILABLE` | The analysis is not in this connection's memory. Run the analyze tool again |
| `TERM_IDS_REQUIRED`, `INVALID_TERM_ID`, `TOO_MANY_TERM_IDS` | `term_details` without term ids, a term id not in this analysis, or more than 20 |
| `FILTER_NOT_SUPPORTED_FOR_VIEW`, `INVALID_OFFSET_RANGE` | A filter the view does not take, or `offsetStart` above `offsetEnd` |
| `CURSOR_MALFORMED`, `CURSOR_VERSION_UNSUPPORTED`, `CURSOR_ANALYSIS_MISMATCH`, `CURSOR_QUERY_MISMATCH`, `CURSOR_OUT_OF_RANGE` | The cursor cannot be used with this request |
| `ITEM_TOO_LARGE`, `RESPONSE_TOO_LARGE` | A single item or the complete response would pass its ceiling |

## 11. Limits and limitations

- PDF files must have a text layer. Scanned images are not read. There is no OCR.
- Legacy `.doc` files are refused. Save them as `.docx`.
- One file per call. Directories, globs and recursive scans are refused.
- Stored analyses do not survive a restart or a closed connection.
- The analyzed text is never returned. Every occurrence carries its exact `matchedText`.

## 12. Tests

```bash
npm run test:mcp
```

This compiles the server and its tests into `.mcp-build` and runs them. `npm test` runs the Focus
suite and then this suite. The tests cover extraction, path security, the six tool contracts,
pagination, targeted retrieval, cursor refusals, page and query hashes, the analysis lifecycle,
complete reconstruction against the engine and the API, and the compiled server over real stdio
with the official MCP client, including byte measurements, protocol-only stdout, stderr
confidentiality, shutdown and a network-deny check.
