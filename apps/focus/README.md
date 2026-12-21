# Klaritee Focus

Deterministic contract analysis. Focus runs the Crane & Shoree engine over a contract and shows the
legal terms it recognizes, what each one means, why it matters, and exactly where it appears.

- **Deterministic.** The same contract and the same engine version always produce the same result,
  byte for byte. No language model is used anywhere in the analysis.
- **Anchored.** Every finding is a real occurrence in the submitted text, with a stable identifier
  and character offsets.
- **Receipted.** Every run carries SHA-256 hashes of the input, the term registry, the occurrence
  ledger and the complete output.
- **Self-contained.** It runs on your computer with no account, no database server and no hosted
  service.

## Run it

Requirements: [Node.js](https://nodejs.org/) 24 or newer, and npm.

```bash
npm install
```

```bash
npm run dev
```

Open [http://localhost:3002](http://localhost:3002). Paste a contract or upload a PDF, DOCX, TXT or
Markdown file, and run the analysis.

That is the whole setup. Sign-in and an external database are optional; [SETUP.md](SETUP.md) explains
both.

For a production build on your computer:

```bash
npm run build
```

```bash
npm start
```

## What you get

| View | What it shows |
| --- | --- |
| Brief | Each recognized term, its plain-English meaning, why it matters, and every place it appears in the contract |
| Spotted | All recognized terms by category and how often each appears |
| Reports | Executive Summary, Report of Findings, Flagged Clauses, Certificate of Analysis, Compliance & Governance Report, Category Coverage, Audit, and an Annotated Redline Word document |
| Pretentious | An alternative presentation of the same analysis |

The engine recognizes 1,967 terms through 2,547 aliases across 21 categories
(`src/craneShoree/terms`, registry `crane-shoree-legal-terms` version 1.0.0).

## Extensions

The **Extensions** page in the app downloads two clients, each configured for the server you
download them from:

- **Chrome extension**: highlights recognized terms on any web page and opens the analysis in the
  side panel. Load it unpacked from `chrome://extensions`.
- **Word add-in**: highlights recognized terms in the open Word document. Word loads add-ins over
  HTTPS only; see [SETUP.md](SETUP.md#word-add-in).

## API

Create a key in **Settings → API Access**. Keys start with `kf_contracts_`; only a SHA-256 hash of
each key is stored. A user can hold ten active keys.

```bash
curl -X POST http://localhost:3002/api/analyze/contract \
  -H "Authorization: Bearer kf_contracts_..." \
  -H "Content-Type: application/json" \
  -d '{"text": "This Agreement shall be governed by the laws of the State of Delaware."}'
```

The response is JSON:

| Field | Meaning |
| --- | --- |
| `sourceText` | The exact text that was analyzed |
| `occurrences` | Every recognized occurrence: `occurrenceId`, `termId`, `canonicalTerm`, `matchedText`, `category`, `startOffset`, `endOffset`, `aliasId`, `matchPriority` |
| `groups` | One entry per recognized term, with its definitions, `whyItMatters`, `inspectNearby` and its occurrences |
| `occurrenceCount`, `uniqueTermCount` | Totals |
| `inputHash`, `registryHash`, `occurrencesHash`, `deterministicOutputHash` | SHA-256 receipts |

Errors return `{ "error": "...", "code": "..." }`:

| Status | `code` | When |
| --- | --- | --- |
| 400 | none | The request body has no contract text |
| 401 | `UNAUTHORIZED` | No signed-in session and no API key (only when sign-in is turned on) |
| 401 | `API_KEY_MALFORMED`, `API_KEY_INVALID`, `API_KEY_REVOKED` | Key format invalid, unknown, or revoked |
| 403 | `API_KEY_SCOPE_MISMATCH` | Key scoped for a different API surface |
| 503 | `API_KEYS_UNAVAILABLE` | The key store could not be reached |
| 500 | `ENGINE_FAILURE` | The engine failed |

Without sign-in, the workspace's own requests need no key. A request that presents a key is always
checked against the key store.

| Route | Purpose |
| --- | --- |
| `POST /api/analyze/contract` | Analyze contract text |
| `POST /api/extract-text` | Convert an uploaded PDF, DOCX, TXT or MD file (form field `file`, up to 10 MB) to plain text |
| `GET /api/api-keys`, `POST /api/api-keys` | List or create API keys |
| `POST /api/api-keys/{keyId}/revoke` | Revoke a key. The row is kept for audit |
| `GET /downloads/klaritee-extension.zip` | The Chrome extension, set to this server's address |
| `GET /word-addin/manifest.xml` | The Word add-in manifest, set to this server's address |

## MCP server

Focus also runs locally as an MCP server over stdio, giving agents deterministic term recognition,
exact offsets, registry definitions, and SHA-256 receipts before they reason or act on a contract.
Setup, all six tools, schemas, and examples live in [MCP.md](MCP.md).

## Project layout

| Path | Contents |
| --- | --- |
| `src/craneShoree` | The Crane & Shoree engine: term registry, matching, proof hashes, reports |
| `src/shared` | Report and Word-document helpers shared by the reports |
| `src/wordAddin` | Mapping engine occurrences onto Word document ranges |
| `app` | Next.js pages and API routes |
| `components` | Workspace and results interface |
| `lib/documentExtraction` | Turning an uploaded PDF, DOCX, TXT or MD file into plain text, shared by the upload route and the MCP server |
| `lib/auth` | Optional sign-in: Clerk when configured, a single local user otherwise |
| `lib/apiKeys` | API keys |
| `lib/database` | The built-in database |
| `lib/extension`, `lib/wordAddin` | Building the extension download and the Word manifest for a server |
| `browser-extension` | Chrome extension source |
| `word-addin` | Word add-in manifest template |
| `migrations` | PostgreSQL schema for API keys |
| `tests` | Engine, API-key, extension, Word add-in and release tests |
| `mcp` | The local MCP server, its tools and its tests. See [MCP.md](MCP.md) |

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Development server on port 3002 |
| `npm run build` | Production build |
| `npm start` | Production server on port 3002 |
| `npm test` | Runs the complete engine, API, extraction and MCP suite on the Node test runner. It compiles and runs `src/` and `tests/`, then compiles and runs `mcp/tests` |
| `npm run build:mcp` | Compiles the MCP server into `.mcp-build/` |
| `npm run test:mcp` | Compiles and runs only the MCP tests |
| `npm run lint` | ESLint |
| `npm run package:extension` | Writes `dist/klaritee-extension.zip`. Add `-- --origin https://your-server` to point it at another server |

## License

GNU Affero General Public License v3.0. See [LICENSE](LICENSE). If you run a modified version of
Focus as a network service, the AGPL requires you to offer its users the corresponding source.

Klaritee names and marks are not licensed for branding or endorsement.

Findings are engineering output, not legal advice.
