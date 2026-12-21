# Source snapshots

The four reference systems were assembled from exact historical Klaritee source snapshots on December 10–11, 2026. Klaritee Focus was added on December 15, 2026; see its section below.

| Level One application | Source | Source commit |
| --- | --- | --- |
| Checkpoint V0 | `Klaritee/Klaritee-UI` | `1e58bfff7a50646874369bd544164651cf9c2474` |
| Verify Reference and Contracts Reference | `Klaritee/klaritee-verify` | `1ca90624d67c6bd5fa0f8267aa2807735bcc11d6` |
| Legal Knowledge Base Reference | `Klaritee/legal-Knowledge-base` | `f1fdc3200531d2cb7373347142bba3662feb06c1` |
| Klaritee Focus | `Klaritee/klaritee-focus` | `6fccea60e6a03a55b4ad29b9a0fd3376f94de14c` |

Release-specific changes to the reference systems are intentionally narrow:

- placed the applications in one repository;
- removed account, database, and API-key requirements from the public analysis routes;
- disabled external LLM execution in the public Contract endpoint;
- included all 43 Contract detectors from the source snapshot, with the engine, Contract Lens and model test suites, golden fixtures and test vectors;
- made run identifiers and operational metadata deterministic;
- added repeatability checks, CI, licensing, and public-run instructions;
- excluded unrelated current-product code, secret-bearing files, backups, and private infrastructure.
- migrated the Legal Knowledge Base as files without importing its private Git history;
- included the complete generated TAP runtime (632 files, 2,276,705,627 bytes, import `TAP_IMPORT_db3d6f9a2904f090076776109b7820ebce6cd687e70814d15760a3e9be22a1cf`) in normalized form: the 590 non-shard files byte for byte, and the 42 reference shards without their `normalizedContext` and `rawContext` fields, which duplicate the contract text already stored in `contracts/` (99,029,987 bytes committed);
- added `runtime.sha256`, the SHA-256 of all 632 source runtime files; `npm run runtime:hydrate` rebuilds the 42 shards and accepts each only if it matches, and `npm run runtime:verify` checks all 632 files and the manifest values;
- moved fixture and raw-corpus builds to their own directories, required an explicit build target, and removed the automatic raw-corpus to fixture fallback;
- removed private deployment addresses;
- stopped the legal-baseline endpoint from accepting `runtimeRoot` in the request body, which let any caller choose the server directory the runtime was read from; such requests now return `400 INVALID_BODY`;
- omitted five files without behavior: the empty root `.gitkeep` and `noop`, the two empty `internalBaselines` placeholders, and the `atticus-governing-law-smoke` workflow, whose smoke test runs in the Level One CI job.

The underlying detector and scoring implementations otherwise retain their historical behavior.

## Klaritee Focus

Klaritee Focus was added on December 15, 2026, as files without its Git history. The Crane & Shoree
engine (`src/craneShoree`, 79 files) was byte-identical to the source commit at that release. Release changes:

- licensed `apps/focus` under AGPL-3.0;
- removed billing, pricing, Stripe, usage metering, and document fingerprinting, with their routes, settings panels, and migrations 001–007;
- removed the marketing website, the Replication Edition, the litigation engine, the Data Policy and Feedback pages, the Founding Firm application form, and the user-guide PDF, which carried pricing and personal metadata;
- removed the packages `@vercel/analytics`, `stripe`, `katex`, `@types/katex`, `mermaid`, `playwright-core`, `class-variance-authority`, `clsx`, `tailwind-merge`, `zod`, `ts-node`, and `tsconfig-paths`, an unused seal component, and unused fonts and images;
- declared `server-only`, which the sign-in module imports, and moved `@electric-sql/pglite` from development to runtime dependencies;
- opened the release directly into the contract workspace;
- made sign-in optional: with no Clerk keys, Focus runs as one local user with no sign-in;
- stored API keys in a built-in PGlite database when `DATABASE_URL` is not set, applying migration 008 on first use;
- built the Chrome extension download and the Word add-in manifest on request for the server's own address, replacing the production address and the production add-in ID;
- removed the usage display from the Chrome extension;
- moved the development and production server to port 3002;
- required Node.js 24, whose `Promise.try` the PDF reader needs;
- added local-mode, built-in-database, extension, and Word-manifest tests, and a repeated-run byte-identity test for the API;
- replaced the README and added SETUP.md.

### MCP server (December 21, 2026)

This release adds a local MCP server to Klaritee Focus. Changes:

- added the MCP server in `apps/focus/mcp` with six tools, documented in `apps/focus/MCP.md`.
- moved file-to-text conversion from the upload route into `lib/documentExtraction`, so the upload route and the MCP server share one implementation. The route's responses are unchanged.
- moved the term ordering rule into `src/craneShoree/presentation/termOrder.ts`, so the grouped term view and the MCP term index share one definition. Group and occurrence order are unchanged, and tests compare them with the previous ordering.
- added `@modelcontextprotocol/server` and `zod` 4.6.7 as runtime dependencies and `@modelcontextprotocol/client` as a development dependency.
- made `npm test` run the MCP tests after the existing Focus tests.
