# Klaritee Focus (`klaritee-level-one`)

**A deterministic contract engine built for AI agents and legal reviewers alike. Before an agent reads, routes, or acts on an agreement, Focus maps every recognized legal term, anchors each match to exact character positions, and seals the run with SHA-256 cryptographic receipts, byte-identical every time.**

Handing a raw contract straight to a language model comes with real friction and steep inference cost: in production, a 15-turn automated review loop re-ingests system prompts, playbooks, a 60-page contract, and reasoning tokens across every tool call (~1.425M input / 52.5K output tokens = $5.06–$25.31 per run), runs on the same document can drift, sensitive text may leave your network, and afterward there is zero verifiable proof of what the system actually saw when it acted. Running Klaritee Focus first cuts downstream token spend by 99.20% to 100.00% ($0.00–$0.20 per run).

Klaritee Focus gives your agent a fast, checkable first step instead.

Running locally on your own machine or server with zero AI and zero external model calls, Focus evaluates contracts over its local HTTP API or through MCP (Model Context Protocol) and returns clean, structured JSON your own rules can act on immediately. The browser workspace is optional. Open it whenever a human wants to inspect or export. Every run checks against a frozen, hash-sealed registry of **1,967 legal terms (2,547 aliases across 21 categories)**, backed by **420 tests** in `apps/focus` (285 covering the engine, API, extraction, browser extension, Word add-in, and release checks, plus 135 covering the MCP server).

---

## Why run Focus first

- **Built for agents, ready for people.** Any agent, workflow, or script that speaks HTTP or MCP can call Focus directly. Open the browser workspace at `http://localhost:3002` whenever a person wants to review clauses or export reports.
- **Lean agent context by design.** Over MCP, Focus opens with a compact structural summary that stays roughly constant regardless of contract length. Your agent then queries only the categories, terms, and occurrences its task requires, keeping raw contract text off the wire.
- **Byte-identical JSON every run.** The same contract on the same engine version produces identical output down to the byte, giving your agent stable term IDs and fixed field names it can trust without guesswork.
- **Cryptographic receipts on every run.** Every response includes SHA-256 hashes covering the input text, the term registry, the complete occurrence ledger, and the deterministic output, ready to archive alongside any downstream decision and independently verifiable at any time.
- **Private on your infrastructure.** Everything executes locally with zero external model calls, zero required accounts, and zero contract storage. Only hashed copies of optional API keys you create are persisted.
- **Every finding anchored to the page.** Each recognized term comes with exact matched text, UTF-16 character offsets, technical and plain-English definitions, why it matters, and nearby language worth inspecting (such as carve-outs and exceptions).

---

## Token & Gross-Margin Impact

Single-shot prototype prompts (`$0.09–$0.38/run`) hide production unit economics. Once engineering adds multi-turn cross-reference checks, playbook loops, and reasoning passes (`$5.06–$25.31/run`), flat-rate seats ($250/seat/month) breach the **80% SaaS gross-margin threshold** (`$35.00` monthly inference budget after `$15.00` hosting/support COGS) at just **1.4 to 6.9 contracts per month**.

Running **Klaritee Focus** as a pre-LLM verification gate restores single-pass cost structure while preserving deterministic accuracy:

| Architecture / First-Pass Mode | Cost / Run | 10,000 Runs Spend | Max Runs for 80% Margin ($250/seat) | Gross Margin @ 50 Runs/Mo |
| :--- | :---: | :---: | :---: | :---: |
| **Single-Pass Prototype** (1-shot prompt) | $0.09 – $0.38 | $900 – $3,800 | 92 – 389 runs | 86.4% – 92.2% |
| **Multi-Turn Loop** (Mid-tier, $3/$15 per 1M tokens) | $5.06 | $50,625 | 6.9 runs | -7.25% |
| **Multi-Turn Loop** (Flagship / long ctx, $15/$75) | $25.31 | $253,125 | 1.4 runs | -412.25% |
| **Klaritee Focus Hybrid** (JSON delta to LLM) | **$0.04 – $0.20** | **$405 – $2,025** | **173 – 864 runs** | **90.0% – 93.2%** |
| **Klaritee Focus Standalone** (Local HTTP/MCP) | **$0.00** | **$0** | **Unlimited** | **94.00%** |

> **200-Seat Enterprise Impact ($50,000 MRR @ 50 runs/seat/mo):** Recovers **+$50,220 to +$251,100/month** (`$602K–$3.01M` annually) in gross profit while keeping raw contracts 100% on-premise.

---

## How an agent uses Focus

1. **A contract arrives.** Your workflow receives a `.pdf`, `.docx`, `.md`, or `.txt` file.
2. **Focus establishes ground truth.** The agent submits the contract through the local API or MCP server. On our test machine, a 32 KB contract runs in roughly a tenth of a second, and a contract ten times that size finishes in under a second.
3. **Your rules take over.** Your agent reads the structured JSON and acts cleanly:
   - **Clear of watched terms:** route the contract forward and store the SHA-256 receipt alongside the decision.
   - **Escalation term triggered:** pause and hand Legal the exact matched language, offsets, and nearby watch-words.
   - **Deeper review needed:** pass your model only the targeted clauses and definitions Focus surfaced rather than the full document.

Focus supplies the verified facts; your rules determine what happens next.

Full MCP setup, all six MCP tools, and exact schemas live in [apps/focus/MCP.md](apps/focus/MCP.md). The local HTTP API is documented in [apps/focus/README.md](apps/focus/README.md#api).

---

## Try Klaritee Focus in 60 seconds

Requires [Node.js 24+](https://nodejs.org/) and `npm`.

```bash
git clone https://github.com/Klaritee/klaritee-level-one.git
cd klaritee-level-one
npm run install:all
npm run dev:focus
```

- **For agents:** send contracts to `POST http://localhost:3002/api/analyze/contract`, or wire up your MCP host using [apps/focus/MCP.md](apps/focus/MCP.md).
- **For people:** open [http://localhost:3002](http://localhost:3002), paste or upload an agreement, and run it. Export an Executive Summary, Flagged Clauses, Certificate of Analysis, or Annotated Redline Word document, or review directly in Chrome and Microsoft Word with the included extension and add-in.

Zero sign-up, API key, or database configuration is required to start. Optional sign-in, external database setup, the Chrome extension, and the Word add-in are covered in [apps/focus/README.md](apps/focus/README.md) and [apps/focus/SETUP.md](apps/focus/SETUP.md).

---

## Verify repeatability yourself

Every application in this repository runs locally without external model calls. Run the complete test suite:

```bash
npm test
```

Build every application:

```bash
npm run build
```

To deploy Focus standalone, set your project root to `apps/focus`.

### Specification and assessment

- [Klaritee Focus Assessment](https://focus.klaritee.com/replicate#assessment)
- [Klaritee Focus Technical Specification](https://focus.klaritee.com/specification)

---

## Appendix: earlier reference systems

This repository also ships four earlier Klaritee prototypes for teams and researchers studying deterministic document analysis from the ground up. **They are separate historical baselines from earlier development, independent of Klaritee Focus and Klaritee's current calibration stack.** See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) and [ORIGINS.md](ORIGINS.md) for full context.

Requires Node.js 22+ and `npm` after `npm run install:all`:

| Application | Path | Command | Local address |
| --- | --- | --- | --- |
| **Checkpoint V0** (earliest text-analysis prototype) | `apps/checkpoint-v0` | `npm run dev:checkpoint` | [http://localhost:3000](http://localhost:3000) |
| **Verify Reference** (early multi-document workspace) | `apps/verify` | `npm run dev:verify` | [http://localhost:3001/verify/lens/contract](http://localhost:3001/verify/lens/contract) |
| **Contracts Reference** (43-detector Contract Lens inside Verify) | `apps/verify` | `npm run dev:verify` | [http://localhost:3001/verify/lens/contract](http://localhost:3001/verify/lens/contract) |
| **Legal Knowledge Base API** (reference engine built on CUAD v1) | `apps/legal-knowledge-base` | `npm run dev:legal-knowledge-base` | [http://localhost:4001](http://localhost:4001) *(allow ~2.3 GB disk space on first run)* |

## Repository layout

| Path | What's inside |
| --- | --- |
| [`apps/focus`](apps/focus/README.md) | **Klaritee Focus:** deterministic contract engine, local API, MCP server, reports, Chrome extension, and Word add-in (AGPL-3.0) |
| [`apps/write`](apps/write/README.md) | **Klaritee Writing Engine:** deterministic twelve-doctrine writing-verification engine, browser workspace, and local API (AGPL-3.0) |
| [`apps/verify`](apps/verify) | Verify Reference and 43-detector Contracts Reference |
| [`apps/legal-knowledge-base`](apps/legal-knowledge-base/README.md) | Standalone legal-reference API and CUAD-derived runtime |
| [`apps/checkpoint-v0`](apps/checkpoint-v0/README.md) | Earliest local prototype |
| [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md) | Scope boundaries and operating requirements |
| [`ORIGINS.md`](ORIGINS.md) | Source snapshots and release history |

## License

- **Klaritee Focus (`apps/focus`)** is licensed under the **GNU Affero General Public License v3.0** ([apps/focus/LICENSE](apps/focus/LICENSE)). Running a modified version as a network service requires offering its users the corresponding source code under AGPL-3.0.
- **Klaritee Writing Engine (`apps/write`)** is licensed under the **GNU Affero General Public License v3.0** ([apps/write/LICENSE](apps/write/LICENSE)). Running a modified version as a network service requires offering its users the corresponding source code under AGPL-3.0.
- **Everything else in this repository** is licensed under the **Apache License 2.0** ([LICENSE](LICENSE)).
- **Legal Knowledge Base runtime data** derives from CUAD v1 by The Atticus Project under **CC BY 4.0** ([NOTICE](NOTICE)).

## FYI

- Focus delivers deterministic structural evidence (recognized terms, exact offsets, registry definitions, and SHA-256 receipts). Risk scoring, severity ratings, approve/reject decisions, and legal judgment belong to your own workflow or qualified legal counsel. Findings are engineering output, not legal advice.
- Klaritee names and marks remain reserved and outside the source licenses for branding or endorsement.
