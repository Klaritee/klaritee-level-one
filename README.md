# Klaritee Level One (`klaritee-level-one`)

**Deterministic, zero-LLM verification engines for contracts and writing. Headless JSON APIs, sub-second local execution, zero token spend, zero data retention, and byte-for-byte identical outputs sealed with SHA-256 cryptographic receipts.**

Nothing else on the market works like this. Most contract and writing tools wrap a language model, burn tokens on every pass, drift between runs, and hand back a paragraph you cannot audit or replay. Klaritee Level One replaces that layer with deterministic code that runs locally on your own hardware, anchors every finding to exact character offsets, and proves what it saw down to the byte.

This type of byte-for-byte identical verification is not a one-off release. It is the baseline standard to expect across more of Klaritee's products next year. Both flagship engines in this repository are live, open to inspect under AGPL-3.0, and built to be put to work immediately: **Klaritee Focus** for contract verification and agent pipelines, and the **Klaritee Writing Engine** as a usable, customizable, and calibratable twelve-doctrine writing engine.

---

## Two flagship deterministic engines (AGPL-3.0)

| Engine | Path | What it verifies | Speed & scale | Interfaces |
| --- | --- | --- | --- | --- |
| **Klaritee Focus** | [`apps/focus`](apps/focus/README.md) | Contracts against a frozen, hash-sealed registry of **1,967 legal terms (2,547 aliases across 21 categories)**, backed by **420 tests** | `< 0.1s` on 32 KB contracts; under `1s` at 10x size | Headless HTTP API (`:3002`), 6-tool MCP server, browser workspace, Chrome extension, Word add-in |
| **Klaritee Writing Engine** | [`apps/write`](apps/write/README.md) | Rhetorical and structural quality through a fixed **12-doctrine relay** with typed baton handoffs, backward trace, and forward replay, backed by **1,601 tests** | Low double-digit milliseconds on a standard CPU | Headless HTTP JSON API (`:3003`), optional browser workspace ([overview](apps/write/OVERVIEW.md)) |

---

## Why this matters by audience

- **Engineers:** Headless local JSON APIs (plus MCP for Focus) with fixed field names, stable IDs, zero third-party rate limits, and canonical hashes you can enforce directly in CI or pre-send gates.
- **Data scientists and ML teams:** Every run emits deterministic, schema-locked JSON (scores, evidence states, reason codes, exact UTF-16 character offsets, baton handoffs, and backward traces). Pipe that output straight into feature extraction, evaluation harnesses, supervised training datasets, or reward signals for classifiers and fine-tuned models with zero LLM labeling cost and zero stochastic drift.
- **Startups:** Cut contract-review LLM spend by **99.20% to 100.00%** (`$0.00` to `$0.20` per run instead of `$5.06` to `$25.31`), restore **85.9% to 94.0%** SaaS gross margins, and run a fast, customizable writing quality gate without tying unit economics to frontier model pricing.
- **Compliance, legal, and traceability teams:** Same input, same engine version, byte-identical output every time. Store the SHA-256 receipts, canonical chain hashes, and backward traces alongside any decision and replay the exact analysis later to prove what the system saw.

---

## Klaritee Focus: contracts first

Handing a raw contract straight to a language model comes with real friction and steep inference cost: in production, a 15-turn automated review loop re-ingests system prompts, playbooks, a 60-page contract, and reasoning tokens across every tool call (~1.425M input / 52.5K output tokens = `$5.06` to `$25.31` per run), runs on the same document can drift, sensitive text may leave your network, and afterward there is zero verifiable proof of what the system actually saw when it acted. Running Klaritee Focus first cuts downstream token spend by **99.20% to 100.00%** (`$0.00` to `$0.20` per run).

Running locally on your own machine or server with zero AI and zero external model calls, Focus evaluates contracts over its local HTTP API or through MCP (Model Context Protocol) and returns clean, structured JSON your own rules can act on immediately. The browser workspace is optional. Open it whenever a human wants to inspect or export. Every run checks against a frozen, hash-sealed registry of **1,967 legal terms (2,547 aliases across 21 categories)**, backed by **420 tests** in `apps/focus` (285 covering the engine, API, extraction, browser extension, Word add-in, and release checks, plus 135 covering the MCP server).

### Why run Focus first

- **Built for agents, ready for people.** Any agent, workflow, or script that speaks HTTP or MCP can call Focus directly. Open the browser workspace at `http://localhost:3002` whenever a person wants to review clauses or export reports.
- **Lean agent context by design.** Over MCP, Focus opens with a compact structural summary that stays roughly constant regardless of contract length. Your agent then queries only the categories, terms, and occurrences its task requires, keeping raw contract text off the wire.
- **Byte-identical JSON every run.** The same contract on the same engine version produces identical output down to the byte, giving your agent stable term IDs and fixed field names it can trust without guesswork.
- **Cryptographic receipts on every run.** Every response includes SHA-256 hashes covering the input text, the term registry, the complete occurrence ledger, and the deterministic output, ready to archive alongside any downstream decision and independently verifiable at any time.
- **Private on your infrastructure.** Everything executes locally with zero external model calls, zero required accounts, and zero contract storage. Only hashed copies of optional API keys you create are persisted.
- **Every finding anchored to the page.** Each recognized term comes with exact matched text, UTF-16 character offsets, technical and plain-English definitions, why it matters, and nearby language worth inspecting (such as carve-outs and exceptions).

### Token & Gross-Margin Impact

Single-shot prototype prompts (`$0.09` to `$0.38/run`) hide production unit economics. Once engineering adds multi-turn cross-reference checks, playbook loops, and reasoning passes (`$5.06` to `$25.31/run`), flat-rate seats (`$250/seat/month`) breach the **80% SaaS gross-margin threshold** (`$35.00` monthly inference budget after `$15.00` hosting/support COGS) at just **1.4 to 6.9 contracts per month**.

Running **Klaritee Focus** as a pre-LLM verification gate restores single-pass cost structure while preserving deterministic accuracy:

| Architecture / First-Pass Mode | Cost / Run | 10,000 Runs Spend | Max Runs for 80% Margin ($250/seat) | Gross Margin @ 50 Runs/Mo |
| :--- | :---: | :---: | :---: | :---: |
| **Single-Pass Prototype** (1-shot prompt) | $0.09 - $0.38 | $900 - $3,800 | 92 - 389 runs | 86.4% - 92.2% |
| **Multi-Turn Loop** (Mid-tier, $3/$15 per 1M tokens) | $5.06 | $50,625 | 6.9 runs | -7.25% |
| **Multi-Turn Loop** (Flagship / long ctx, $15/$75) | $25.31 | $253,125 | 1.4 runs | -412.25% |
| **Klaritee Focus Hybrid** (JSON delta to LLM) | **$0.04 - $0.20** | **$405 - $2,025** | **173 - 864 runs** | **90.0% - 93.2%** |
| **Klaritee Focus Standalone** (Local HTTP/MCP) | **$0.00** | **$0** | **Unlimited** | **94.00%** |

> **200-Seat Enterprise Impact ($50,000 MRR @ 50 runs/seat/mo):** Recovers **+$50,220 to +$251,100/month** (`$602K` to `$3.01M` annually) in gross profit while keeping raw contracts 100% on-premise.

### How an agent uses Focus

1. **A contract arrives.** Your workflow receives a `.pdf`, `.docx`, `.md`, or `.txt` file.
2. **Focus establishes ground truth.** The agent submits the contract through the local API or MCP server. On our test machine, a 32 KB contract runs in roughly a tenth of a second, and a contract ten times that size finishes in under a second.
3. **Your rules take over.** Your agent reads the structured JSON and acts cleanly:
   - **Clear of watched terms:** route the contract forward and store the SHA-256 receipt alongside the decision.
   - **Escalation term triggered:** pause and hand Legal the exact matched language, offsets, and nearby watch-words.
   - **Deeper review needed:** pass your model only the targeted clauses and definitions Focus surfaced rather than the full document.

Focus supplies the verified facts; your rules determine what happens next.

Full MCP setup, all six MCP tools, and exact schemas live in [apps/focus/MCP.md](apps/focus/MCP.md). The local HTTP API is documented in [apps/focus/README.md](apps/focus/README.md#api).

---

## Klaritee Writing Engine: 12-doctrine deterministic writing verification

The **Klaritee Writing Engine** (`apps/write`) applies the same zero-LLM, byte-identical discipline to outbound and operational writing. It is not an AI-text detector and it does not guess who wrote a draft. It evaluates whether a message actually does the rhetorical and structural work it needs to do.

1. Text is segmented and normalized locally.
2. Twelve doctrines execute in a fixed relay: `ILS -> RTI -> CTS -> ESG -> OGC -> RPI -> NTI -> FVR -> MTE -> MFDX -> RATH -> MCI`.
3. Each doctrine consumes the prior typed baton, emits scores, evidence states, and reason codes, and hands a normalized baton to the next stage.
4. The engine replays its own relay forward, traces it backward, anchors findings to exact sentence spans and character offsets, and seals the output with SHA-256 receipts (`sourceInputHash`, `canonicalChainHash`, `canonicalBatonLineageHash`, and `sentenceReceipt`).

### Built to run headless, calibrate, and feed downstream systems

- **Usable right now:** Captures high-frequency outbound writing failures reliably out of the box (extractive reciprocity, inert calls to action, weak reader positioning, flat narrative tension, high friction relative to value) in low double-digit milliseconds on a standard CPU.
- **Customizable and calibratable:** Scores, bands, thresholds, evidence states, and reason codes are exposed openly rather than hidden behind a single opaque score. Tune boundaries to your own team's standards and lock the new behavior with the existing determinism and integrity tests (`145` suites, `1,601` tests, `31` adversarial fixtures).
- **Headless JSON for models and data systems:** Call `POST http://localhost:3003/api/write-analyze` from any service, batch pipeline, or training job. The canonical JSON output gives ML engineers and data scientists reproducible structured features, span-anchored labels, evaluation benchmarks, and reward signals without paying for or debugging stochastic LLM judges.
- **Hash-locked regression testing:** Store the canonical chain hash of an approved template, macro, or sequence. Any later edit that shifts structural quality is immediately visible and provable.

Read the full positioning, scope, and current calibration status in [apps/write/OVERVIEW.md](apps/write/OVERVIEW.md), and the API reference, commands, and release-verification details in [apps/write/README.md](apps/write/README.md).

---

## Try Focus or the Writing Engine in 60 seconds

Requires [Node.js 24+](https://nodejs.org/) and `npm`.

```bash
git clone https://github.com/Klaritee/klaritee-level-one.git
cd klaritee-level-one
npm run install:all
```

Run **Klaritee Focus** (contracts, port `3002`):

```bash
npm run dev:focus
```

- **For agents:** send contracts to `POST http://localhost:3002/api/analyze/contract`, or wire up your MCP host using [apps/focus/MCP.md](apps/focus/MCP.md).
- **For people:** open [http://localhost:3002](http://localhost:3002), paste or upload an agreement, and run it. Export an Executive Summary, Flagged Clauses, Certificate of Analysis, or Annotated Redline Word document, or review directly in Chrome and Microsoft Word with the included extension and add-in.

Run the **Klaritee Writing Engine** (writing verification, port `3003`):

```bash
npm run dev:write
```

- **Headless API:** send drafts to `POST http://localhost:3003/api/write-analyze` and consume the canonical JSON directly in scripts, pre-send gates, or ML/data pipelines.
- **Browser workspace:** open [http://localhost:3003](http://localhost:3003) to inspect spans, doctrine scores, baton lineage, backward traces, and receipts.

Zero sign-up, API key, or database configuration is required to start either engine. Optional setup details live in [apps/focus/SETUP.md](apps/focus/SETUP.md) and [apps/write/SETUP.md](apps/write/SETUP.md).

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

To deploy Focus standalone, set your project root to `apps/focus`. To deploy the Writing Engine standalone, set your project root to `apps/write`.

### Specification and assessment

- [Klaritee Focus Assessment](https://focus.klaritee.com/replicate#assessment)
- [Klaritee Focus Technical Specification](https://focus.klaritee.com/specification)

---

## Other systems in Level One

This repository also ships four earlier Klaritee reference systems for teams and researchers studying deterministic verification from the ground up. **They are separate historical baselines from earlier development, independent of Klaritee Focus, the Klaritee Writing Engine, and Klaritee's current calibration stack.** See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) and [ORIGINS.md](ORIGINS.md) for full context.

- **Verify Reference (`apps/verify`):** Built for executive communications, quarterly earnings calls, board updates, and investor relations. Runs deterministic detectors that call out concrete credibility and disclosure failures before a script or memo goes public, such as cherry-picked timeframes (`EXEC_DATA_WINDOW_MANIPULATION`), shifting comparison baselines mid-argument (`EXEC_BASELINE_SHIFT`), unattributed exact numbers (`EXEC_FALSE_PRECISION`), implied guaranteed trajectories (`EXEC_FORECAST_SLOPE_ASSERTION`), and internal contradictions within the same scope (`EXEC_INTERNAL_CONTRADICTION`). Early uncalibrated baseline; useful for studying deterministic executive-communication detection.
- **Contracts Reference (`apps/verify`):** The earlier 43-detector Contract Lens inside Verify, preserved as a historical baseline.
- **Legal Knowledge Base API (`apps/legal-knowledge-base`):** Standalone deterministic legal-reference API and content-addressed TAP runtime built on CUAD v1 (20,910 annotated references across 510 contracts, 41 categories, and 33 legal primitives), verified file by file against SHA-256 digests before serving.
- **Checkpoint V0 (`apps/checkpoint-v0`):** Earliest local text-analysis prototype illustrating compact formula and lexicon scoring before cryptographic receipts were added.

Requires Node.js 22+ and `npm` after `npm run install:all`:

| Application | Path | Command | Local address |
| --- | --- | --- | --- |
| **Verify Reference** (executive comms, earnings calls, IR) | `apps/verify` | `npm run dev:verify` | [http://localhost:3001](http://localhost:3001) |
| **Contracts Reference** (43-detector Contract Lens inside Verify) | `apps/verify` | `npm run dev:verify` | [http://localhost:3001/verify/lens/contract](http://localhost:3001/verify/lens/contract) |
| **Legal Knowledge Base API** (reference engine built on CUAD v1) | `apps/legal-knowledge-base` | `npm run dev:legal-knowledge-base` | [http://localhost:4001](http://localhost:4001) *(allow ~2.3 GB disk space on first run)* |
| **Checkpoint V0** (earliest text-analysis prototype) | `apps/checkpoint-v0` | `npm run dev:checkpoint` | [http://localhost:3000](http://localhost:3000) |

## Repository layout

| Path | What's inside |
| --- | --- |
| [`apps/focus`](apps/focus/README.md) | **Klaritee Focus:** deterministic contract engine, local API, MCP server, reports, Chrome extension, and Word add-in (AGPL-3.0) |
| [`apps/write`](apps/write/README.md) | **Klaritee Writing Engine:** deterministic twelve-doctrine writing-verification engine, headless JSON API, and browser workspace (AGPL-3.0); see [OVERVIEW.md](apps/write/OVERVIEW.md) |
| [`apps/verify`](apps/verify) | **Verify Reference** (executive communications, earnings calls, investor relations) and 43-detector **Contracts Reference** |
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

- Focus and the Writing Engine deliver deterministic structural evidence (recognized terms or doctrine scores, exact offsets, reason codes, traces, and SHA-256 receipts). Risk scoring, severity ratings, approve/reject decisions, and professional judgment belong to your own workflow or qualified counsel. Findings are engineering output, not legal, financial, compliance, or other professional advice.
- Klaritee names and marks remain reserved and outside the source licenses for branding or endorsement.
