# Known limitations

## Early reference systems

The four reference systems are a historical baseline, not a calibrated production release.

- Checkpoint V0 uses compact formula and lexicon logic. It does not issue a cryptographic receipt.
- Verify Reference is an early general document engine. Detector behavior varies by document type and has not been calibrated to the current Klaritee standards.
- Contracts Reference runs the full 43-detector Contract Lens from the source snapshot. It does not include later detector generations, current calibration work, or current proprietary systems.
- File extraction supports the included text, PDF, and DOCX paths but formatting-heavy source documents can lose visual structure during extraction.
- Analysis is deterministic for identical normalized text, engine version, and options. Different Unicode normalization, line endings, extraction libraries, or options are different inputs.
- Receipt time and runtime duration are fixed metadata in Level One so identical runs remain byte-for-byte serializable.
- The optional historical LLM enrichment code remains visible for study, but public endpoints disable it and the applications do not require external model calls.
- The Legal Knowledge Base includes the complete TAP runtime derived from CUAD v1 (20,910 references across 510 contracts), licensed CC BY 4.0 by The Atticus Project. It is committed in normalized form (about 99 MB) and occupies about 2.3 GB once `npm run runtime:hydrate` rebuilds its 42 reference shards.
- The Legal Knowledge Base serves a runtime only when every file matches its digest inventory. A runtime configured through `LEGAL_KNOWLEDGE_BASE_RUNTIME_BASE_URL` cannot be verified file by file and is reported `BLOCKED` by `/ready`.
- The hydrated runtime exceeds serverless function size limits. Serverless deployment of the full runtime is not supported in this release; run the Node service or the container.
- `npm run test:fixture` sets the runtime directory with POSIX shell syntax. On Windows, run it from WSL or Git Bash.
- Developers who add another corpus are responsible for its license, attribution, storage, and distribution terms.
- Legal Knowledge Base filesystem paths resolve from the application working directory. Run it through the application scripts or set the deployment root to `apps/legal-knowledge-base`.

For the reference systems, the intended use is straightforward: inspect the baseline, reproduce it, identify where it fails, and improve it.

## Klaritee Focus

These are operating requirements and scope boundaries of this release.

- Klaritee Focus requires Node.js 24 or newer. On Node.js 22, PDF upload fails because the PDF reader uses `Promise.try`; text, DOCX, and Markdown work.
- Klaritee Focus reports matches against the 1,967 terms in its hash-sealed registry, providing structural term recognition rather than a judgment of clause favorability.
- Klaritee Focus without Clerk keys runs in single-user local mode: anyone who can reach the server acts as the same local user and can manage its API keys.
- The Focus built-in database (PGlite in `.focus-data/`) serves one server process at a time. For multiple processes or a hosted deployment, set `DATABASE_URL`.
- `DATABASE_URL` in Focus requires a Neon connection string, as the Neon serverless driver sends statements over HTTPS rather than standard TCP PostgreSQL.
- The Focus Word add-in requires a Word-trusted HTTPS origin to load the task pane (over `http://localhost`, only the manifest downloads).
- The Focus MCP server keeps each analysis in memory for one connection only. An analysis clears after release, after 30 idle minutes, on LRU eviction past 4 active analyses, or when the connection closes; re-run analysis on the same input to regenerate the identical `analysisId`.
- The Focus MCP server scopes file reads strictly to directories listed in `KLARITEE_FOCUS_MCP_ALLOWED_ROOTS`. When unset, text analysis and other tools run normally while file access remains off.
- The Focus MCP server accepts up to 8 MiB of text and 10 MB per file. Responses stay within fixed UTF-8 byte ceilings rather than model-specific token counts, while large inputs still require proportional memory and runtime to analyze.

## Klaritee Writing Engine

These are operating requirements and scope boundaries of this release.

- The Writing Engine is built and tested on Node.js 24 and declares Node.js 24 or newer. Its
  determinism check also passes on Node.js 22.
- The release serves one API route, `POST /api/write-analyze`. The single-doctrine and `/v1/drafts`
  endpoints of the private hosted service are not part of it.
- Determinism covers identical text after outer whitespace is trimmed. Any other difference in the
  text, including line endings or Unicode normalization, is a different input with different hashes.
- This release contains no calibration studies. Bands, weights, and thresholds are the engine's own
  deterministic values, and its results describe writing structure rather than predict outcomes.
- `WRITE_ENGINE_KEY` is one shared key. The route has no per-user keys and no rate limiting. The
  workspace page sends no key, so with a key set the page returns `Unauthorized`.
- Request bodies are limited to 1 MB.
- As in the source repository, test files are compiled for Jest without type checking. Strict type
  checking covers the engine and the application. Eight type errors exist in four copied test
  files, and they do not affect any test result.
- The copied engine and test files are unchanged, so ESLint reports 77 warnings in them (52 in `src`,
  25 in `tests`): `any` types, unused variables, `require` calls, and one unused directive. Release
  code has none.

## All applications

- Findings are engineering output, not legal, financial, compliance, or professional advice.
