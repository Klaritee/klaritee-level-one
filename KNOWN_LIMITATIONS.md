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
- Klaritee Focus recognizes the 1,967 terms in its registry. A term outside the registry is not reported, and recognition is not a judgement of whether a clause is favourable.
- Klaritee Focus without Clerk keys has no sign-in: anyone who can reach the server is the same local user and can manage its API keys.
- The Focus built-in database (PGlite in `.focus-data/`) serves one server process at a time. For several processes or a deployment, set `DATABASE_URL`.
- `DATABASE_URL` in Focus must be a Neon connection string. The Neon serverless driver sends statements over HTTPS and cannot connect to a standard PostgreSQL server.
- The Focus Word add-in loads only from an HTTPS address that Word trusts. Over `http://localhost` the manifest downloads but Word does not load the task pane.
- The Focus MCP server keeps each analysis in memory for one connection only. An analysis is gone after it is released, after 30 idle minutes, when a fifth analysis pushes out the oldest, or when the connection closes. Analyze the contract again to get a new `analysisId`.
- The Focus MCP server reads files only inside the folders listed in `KLARITEE_FOCUS_MCP_ALLOWED_ROOTS`. With the variable unset, file analysis is refused and text analysis still works.
- The Focus MCP server accepts at most 8 MiB of text and 10 MB per file. Responses stay under fixed byte limits, but a very large input still needs memory and time to analyze. The limits count bytes, not model tokens.

## All applications

- Findings are engineering output, not legal, financial, compliance, or professional advice.
