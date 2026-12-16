# Klaritee Level One

Walking into a negotiation knowing every obligation, carve-out, and risk on the page changes how fast you move and how confidently you sign.

Klaritee built deterministic contract and verification engines for people who want total clarity before they sign. When Klaritee flags a clause, you see the exact words on the page, get the same answer every time you run it, and walk away with a cryptographic receipt proving what was checked.

Klaritee Level One brings that standard to your own machine. It ships Klaritee Focus, Klaritee's flagship deterministic contract engine, alongside four earlier Klaritee reference systems so lawyers, founders, executives, developers, and researchers can run it locally, inspect how every decision works, and build on top of it.

---

## Klaritee Focus

Klaritee Focus runs locally on your computer with zero AI. Paste text or upload a PDF, Word file, Markdown, or plain text to see every important term in seconds.

For every legal term it flags, Klaritee Focus shows you the exact words on the page, gives you the definition, breaks it down in plain English, explains why it matters, and tells you what other words to look for nearby. It marks every spot each term appears so you see how clauses connect across the full agreement. Every check runs against a validated, frozen, hash-sealed registry of 1,967 legal terms (2,547 aliases across 21 categories), backed by 269 tests.

- **Same answer every time.** Run the same contract twice and get byte-identical output, sealed with SHA-256 cryptographic receipts you can keep on file and verify anytime.
- **Every flag grounded in the text.** Each highlight anchors to the exact passage in your document, with nearby words called out so you catch exceptions and related language right away.
- **Complete privacy on your machine.** Everything runs locally with zero AI, accounts, or cloud uploads. Your confidential agreements stay under your control.
- **Ready everywhere you review contracts.** Run it in your browser, export reports (Executive Summary, Flagged Clauses, Certificate of Analysis, and an Annotated Redline Word doc), highlight terms on any webpage with the Chrome extension, review inside Microsoft Word, or connect through the local API.

### Try Klaritee Focus in 60 seconds

Requires [Node.js 24+](https://nodejs.org/) and `npm`.

```bash
git clone https://github.com/Klaritee/klaritee-level-one.git
cd klaritee-level-one
npm run install:all
npm run dev:focus
```

Open [http://localhost:3002](http://localhost:3002), paste or upload a contract, and run it.

That's it — no sign-up, no API keys, and no database setup needed. Optional sign-in, external database setup, Chrome extension, Word add-in, and full technical architecture are documented in [apps/focus/README.md](apps/focus/README.md) and [apps/focus/SETUP.md](apps/focus/SETUP.md).

### References

- [focus.klaritee.com/replicate#assessment](https://focus.klaritee.com/replicate#assessment)
- [focus.klaritee.com/specification](https://focus.klaritee.com/specification)

---

## Build your own deterministic legal tools (Reference Systems)

Alongside Klaritee Focus, this repository includes four earlier Klaritee systems so you can see how deterministic document analysis is built from the ground up — and adapt them into NDA screeners, contract-intake tools, obligation trackers, compliance checks, or legal-tech benchmarks.

1. **Checkpoint V0** (`apps/checkpoint-v0`) — Our earliest local text-analysis prototype.
2. **Verify Reference** (`apps/verify`) — Early document-verification workspace supporting multiple document types.
3. **Contracts Reference** (`apps/verify`) — The 43-detector Contract Lens inside Verify, with contract profiles, findings, maps, negotiation planning, and receipts.
4. **Legal Knowledge Base Reference** (`apps/legal-knowledge-base`) — Standalone legal-reference engine and API built on the CUAD v1 dataset.

*Note: These four reference systems are early, uncalibrated baselines shared for transparency, learning, and community building. They do not represent Klaritee's current production tier or calibration stack. See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) and [ORIGINS.md](ORIGINS.md) for full context.*

### Run the reference systems

Requires Node.js 22+ and `npm` (after `npm run install:all`):

| Application | Command | URL |
| --- | --- | --- |
| Checkpoint V0 | `npm run dev:checkpoint` | [http://localhost:3000](http://localhost:3000) |
| Verify & Contracts Reference | `npm run dev:verify` | [http://localhost:3001/verify/lens/contract](http://localhost:3001/verify/lens/contract) |
| Legal Knowledge Base API | `npm run dev:legal-knowledge-base` | [http://localhost:4001](http://localhost:4001) *(allow ~2.3 GB disk space on first run)* |

---

## Verify repeatability yourself

Every application in this repository is built to produce repeatable, verifiable output without external model calls. Run the full verification suite locally:

```bash
npm test
```

To build all applications:

```bash
npm run build
```

For deployment, set the project root to `apps/focus`, `apps/verify`, `apps/legal-knowledge-base`, or `apps/checkpoint-v0`.

## Repository layout

| Path | What's inside |
| --- | --- |
| [`apps/focus`](apps/focus/README.md) | **Klaritee Focus** — local contract workspace, reports, API, Chrome extension, and Word add-in (AGPL-3.0) |
| [`apps/verify`](apps/verify) | Verify Reference and 43-detector Contracts Reference |
| [`apps/legal-knowledge-base`](apps/legal-knowledge-base/README.md) | Standalone legal-reference API and CUAD-derived runtime |
| [`apps/checkpoint-v0`](apps/checkpoint-v0/README.md) | Earliest local prototype |
| [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md) | Scope boundaries and operating requirements |
| [`ORIGINS.md`](ORIGINS.md) | Source snapshots and release history |

## License

- **Klaritee Focus (`apps/focus`)** is licensed under the **GNU Affero General Public License v3.0** ([apps/focus/LICENSE](apps/focus/LICENSE)). If you run a modified version as a network service, AGPL-3.0 requires offering users the corresponding source.
- **Everything else in this repository** is licensed under **Apache License 2.0** ([LICENSE](LICENSE)).
- **Legal Knowledge Base runtime data** is derived from CUAD v1 by The Atticus Project under **CC BY 4.0** ([NOTICE](NOTICE)).

Klaritee names and marks are not granted for branding or endorsement. Findings are engineering output, not legal advice.
