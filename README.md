# Klaritee Focus (`klaritee-level-one`)

**A contract engine your AI agent can call before it reads a contract. Focus finds the legal terms in the document, shows exactly where each one appears, and gives the same answer every time. Every result comes with SHA-256 receipts, so anyone can check later what Focus found.**

Many teams building AI agents hand the whole contract to the agent's language model. That has real costs. The model reads every page, boilerplate included. Two runs on the same contract can come back different. The contract may leave your network. And afterward there is no record anyone can check that shows what the agent was looking at when it acted.

Klaritee Focus gives your agent a fixed, checkable first step instead.

Focus runs on your own computer or server. It uses no AI model. Your agent calls it through the local API or through MCP (Model Context Protocol), gets back structured JSON, and then applies your own rules to that JSON. The screen is optional. Focus checks every contract against a frozen, hash-sealed registry of **1,967 legal terms (2,547 aliases in 21 categories)**. In this release, `npm test` in `apps/focus` runs **420 tests**: 285 tests for the engine, API, file reading, browser extension, Word add-in and release checks, and 135 tests for the MCP server.

---

## Why run Focus first

- **Made for agents. The screen is optional.** Any agent, workflow tool or script that can send an HTTP request or use MCP can call Focus. Open the browser view at `http://localhost:3002` only when a person wants to look.
- **Your agent reads less.** Through MCP, Focus first returns a short summary. The summary stays about the same size however long the contract is. Your agent then asks only for the terms it needs. The MCP server never sends the contract text back.
- **The same JSON every time.** The same contract on the same engine version gives the same output, byte for byte. Your agent can rely on fixed field names and stable term IDs instead of guessing.
- **A receipt for every result.** Every run returns SHA-256 hashes of the input text, the term registry, the list of found terms and the full output. Your agent can save them with whatever it decides, and anyone can rerun Focus later to confirm them.
- **Your contracts stay with you.** Focus runs inside your own setup. It makes no outside model calls, needs no account by default, and never stores contract text. The only thing it saves is a hashed copy of each API key you create.
- **Every finding points to the page.** Each term comes with the exact words and character positions in the document, a plain-English definition, why the term matters, and nearby words worth checking, such as exceptions.

Focus does not decide for you. It does not score risk, rate severity, approve or reject a contract, or give legal advice. It tells your agent what is in the document and where. Your rules decide what happens next.

---

## How an agent uses Focus

1. **A contract arrives.** Your agent gets a `.pdf`, `.docx`, `.md` or `.txt` file from wherever your workflow starts.
2. **Focus runs first.** The agent sends the contract to Focus through the local API or the MCP server. On our test machine, a 32 KB contract took about a tenth of a second, and one ten times that size took under a second.
3. **Your agent applies your rules.** It reads the JSON and acts on it. For example:
   - **None of your watched terms appear:** route the contract on and save the receipt with the decision.
   - **A term you treat as a stop appears:** pause and send Legal the exact words and their position in the document.
   - **Something needs a closer look:** give the model only the terms and passages Focus pointed to, not the whole contract.

You choose which terms matter and what each rule does. Focus supplies the facts those rules run on.

MCP setup, the six MCP tools and their exact schemas are in [apps/focus/MCP.md](apps/focus/MCP.md). The local API is described in [apps/focus/README.md](apps/focus/README.md#api).

---

## Try Klaritee Focus in 60 seconds

Requires [Node.js 24+](https://nodejs.org/) and `npm`.

```bash
git clone https://github.com/Klaritee/klaritee-level-one.git
cd klaritee-level-one
npm run install:all
npm run dev:focus
```

- **For agents:** send contracts to `POST http://localhost:3002/api/analyze/contract`, or connect your MCP host by following [apps/focus/MCP.md](apps/focus/MCP.md).
- **For people:** open [http://localhost:3002](http://localhost:3002), paste or upload a contract, and run it. You can export an Executive Summary, Flagged Clauses, a Certificate of Analysis and an Annotated Redline Word document. A Chrome extension and a Microsoft Word add-in are also included.

No sign-up, API key or database setup is needed to start. Optional sign-in, your own database, the Chrome extension and the Word add-in are covered in [apps/focus/README.md](apps/focus/README.md) and [apps/focus/SETUP.md](apps/focus/SETUP.md).

---

## Check repeatability yourself

Nothing in this repository calls an outside model. Run every test in the repository:

```bash
npm test
```

Build every app:

```bash
npm run build
```

To deploy Focus on its own, set your project root to `apps/focus`.

### Specification and assessment

- [Klaritee Focus Assessment](https://focus.klaritee.com/replicate#assessment)
- [Klaritee Focus Technical Specification](https://focus.klaritee.com/specification)

---

## Appendix: earlier reference systems

This repository also includes four earlier Klaritee prototypes for people who want to study how deterministic document analysis is built. **They are separate from Klaritee Focus. They are early, uncalibrated baselines and do not reflect Focus or Klaritee's current calibration.** See [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) and [ORIGINS.md](ORIGINS.md).

They need Node.js 22+ and `npm`, after `npm run install:all`.

| Application | Path | Command | Local address |
| --- | --- | --- | --- |
| **Checkpoint V0** (earliest text analysis prototype) | `apps/checkpoint-v0` | `npm run dev:checkpoint` | [http://localhost:3000](http://localhost:3000) |
| **Verify Reference** (early workspace for several document types) | `apps/verify` | `npm run dev:verify` | [http://localhost:3001/verify/lens/contract](http://localhost:3001/verify/lens/contract) |
| **Contracts Reference** (the 43-detector Contract Lens inside Verify) | `apps/verify` | `npm run dev:verify` | [http://localhost:3001/verify/lens/contract](http://localhost:3001/verify/lens/contract) |
| **Legal Knowledge Base API** (reference engine built on CUAD v1) | `apps/legal-knowledge-base` | `npm run dev:legal-knowledge-base` | [http://localhost:4001](http://localhost:4001) (needs about 2.3 GB of disk on first run) |

## Repository layout

| Path | What's inside |
| --- | --- |
| [`apps/focus`](apps/focus/README.md) | **Klaritee Focus**: the contract engine, local API, MCP server, reports, Chrome extension and Word add-in (AGPL-3.0) |
| [`apps/verify`](apps/verify) | Verify Reference and the 43-detector Contracts Reference |
| [`apps/legal-knowledge-base`](apps/legal-knowledge-base/README.md) | Standalone legal reference API and CUAD-derived data |
| [`apps/checkpoint-v0`](apps/checkpoint-v0/README.md) | Earliest local prototype |
| [`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md) | Scope limits and operating requirements |
| [`ORIGINS.md`](ORIGINS.md) | Source snapshots and release history |

## License

- **Klaritee Focus (`apps/focus`)** is licensed under the **GNU Affero General Public License v3.0** ([apps/focus/LICENSE](apps/focus/LICENSE)). If you run a modified version as a network service, AGPL-3.0 requires you to offer its users the matching source code.
- **Everything else in this repository** is licensed under the **Apache License 2.0** ([LICENSE](LICENSE)).
- **Legal Knowledge Base runtime data** comes from CUAD v1 by The Atticus Project under **CC BY 4.0** ([NOTICE](NOTICE)).

Klaritee names and marks are not licensed for branding or endorsement. Findings are engineering output, not legal advice.
