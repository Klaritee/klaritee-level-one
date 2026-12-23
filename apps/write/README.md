# Klaritee Writing Engine

Klaritee Writing Engine is a deterministic writing-verification engine. It analyzes the structure,
evidence, specificity, relevance, friction, ask, value, sequence, continuity, risk, and resolution of
a draft through a fixed twelve-doctrine relay. It uses no language model. Every result is anchored to
the submitted text and accompanied by replay, trace, and cryptographic receipts.

- **Deterministic.** The same draft and the same engine version always produce the same response,
  byte for byte. No language model and no external service is used anywhere in the analysis.
- **Anchored.** Every finding points to the exact sentence and character range it came from. The
  workspace highlights a span only when those offsets reproduce the quoted text exactly.
- **Receipted.** Every claimable run carries SHA-256 hashes of the source input, the canonical
  doctrine chain, the baton lineage, the segmented text, and the sentence layer.
- **Replayable.** On every claimable run the engine replays its own relay forward and traces it
  backward, and reports whether both paths agree.
- **Self-contained.** It runs on your computer with no account, no key, no database, and no hosted
  service.

This is the actual engine. The doctrine implementations, variables, weights, bands, thresholds,
registries, reason codes, sentence pools, and finding-family templates are the ones the engine runs.
[RELEASE_MANIFEST.json](RELEASE_MANIFEST.json) lists the SHA-256 of every engine file, and
`npm run verify:release` proves your copy still matches.

For what the engine is good for, where it is not calibrated yet, and how teams use its headless JSON
in production workflows and ML training or evaluation pipelines, see [OVERVIEW.md](OVERVIEW.md).

## Run it

Requirements: [Node.js](https://nodejs.org/) 24 or newer, and npm.

```bash
npm install
```

```bash
npm run dev
```

Open [http://localhost:3003](http://localhost:3003). Paste a draft and select **Run write-analyze**.

That is the whole setup. An optional access key for hosted use is covered in [SETUP.md](SETUP.md).

For a production build on your computer:

```bash
npm run build
```

```bash
npm start
```

## What you get

The workspace at `/` renders the engine response exactly as it arrives.

| Section | What it shows |
| --- | --- |
| Hero verdict | The engine's lead sentence, engine and contract versions, and the deterministic and replay flags |
| Supporting sentences | Spot on, Effort check, and Worth adjusting |
| At a glance | Every doctrine with its band, band label, score, truth state, resolution class, and labels |
| Zoom | Each doctrine opened up: scores, reason codes, every variable with its evidence state and truth state, and the normalized, prior, and raw batons |
| Findings in your text | Your draft with every finding-family span highlighted, and each finding's family, subtype, severity tier, reason code, doctrine, sentence, and offsets |
| Attribution | The span-attribution state |
| Audit and integrity | Doctrine count, baton hops, trace length, replay, baton integrity, and trace integrity |
| Relay receipt | Source, chain, and baton-lineage hashes, the proof matrix, and the final review |
| Sentence receipt | The sentence-layer hash and every selected sentence with its pool, index, seed, and hash |
| Baton lineage and backward trace | The complete relay hand-offs and the reverse path |
| Raw response | The full JSON |

A draft too short or too fragmentary to analyze lawfully returns a non-claimable result instead,
with its reason codes, classifier metrics, and a claimability receipt.

## The twelve doctrines

The relay runs in this fixed order. Each doctrine hands a baton to the next. Each definition is taken
from the doctrine's own definition file in `src/verification/doctrines/<id>/core/`.

| Order | Doctrine | Definition |
| --- | --- | --- |
| 1 | ILS, Interpretive Load Surface | ILS quantifies interpretive burden a reader must absorb to recover intent. |
| 2 | RTI, Reciprocity Tension Index | Measures the balance of reciprocity in communication exchanges: whether the message creates fair value exchange or applies extractive pressure. |
| 3 | CTS, Continuity Transfer Score | Measures whether a message preserves, carries forward, and advances existing reality rather than resetting or ignoring it. |
| 4 | ESG, Emotional Specificity Gradient | Measures the degree to which a message expresses precise, situation-aligned emotional relevance rather than generic, reusable emotional language. |
| 5 | OGC, Outcome Gravity Coefficient | Measures the degree to which a message creates a credible, situation-aligned pull toward action. |
| 6 | RPI, Reader Positioning Integrity | Measures how accurately and appropriately a message positions the reader within the interaction. |
| 7 | NTI, Narrative Tension Integrity | Measures the degree to which a message creates and sustains meaningful forward pressure. |
| 8 | FVR, Friction-to-Value Ratio | Measures the ratio between what the reader must expend and what the reader receives. |
| 9 | MTE, Meaning Transfer Efficiency | Measures how efficiently intended meaning survives transmission. |
| 10 | MFDX, Meaning Friction Differential | Net difference between intent delivered and meaning friction introduced. |
| 11 | RATH, Reciprocity Activation Threshold | Measures whether a message crosses from passive reading into active response. |
| 12 | MCI, Meaning Curvature Index | Measures how meaning evolves across the message trajectory. |

The rules the engine is built on are in [docs/architecture](docs/architecture): the
[Klaritee Logic Standard](docs/architecture/KLARITEE_LOGIC_STANDARD.md), the
[IGI Emergent Schema](docs/architecture/IGI_EMERGENT_SCHEMA.md), the
[IGI Schema Invariants](docs/architecture/IGI_SCHEMA_INVARIANTS.md), canonical serialization, canonical
types, the receipt law layer, verification integrity, and the ILS trace design.

## API

```bash
curl -X POST http://localhost:3003/api/write-analyze \
  -H "Content-Type: application/json" \
  -d '{"text": "Following up on your deployment blocker. This fix resolves the staging failures. Reply approve before Friday."}'
```

The response body is exactly what the engine returns. The route adds nothing and removes nothing.

A claimable draft returns:

| Field | Meaning |
| --- | --- |
| `success`, `claimability` | `true` and `"CLAIMABLE"` |
| `engineVersion`, `contractVersion` | `2026.1.0` and `P0-1.0.0` in this release |
| `data.sourceInput` | The exact text analyzed, after trimming outer whitespace |
| `data.chain` | The twelve doctrine hops, each with its result, normalized baton, and prior baton |
| `data.batonLineage`, `data.backwardTrace` | The forward hand-offs and the reverse trace |
| `data.replayVerification`, `data.deterministic` | Forward replay result and the determinism flag |
| `data.audit` | Baton, trace, and replay integrity checks |
| `data.receipt` | `sourceInputHash`, `canonicalChainHash`, `canonicalBatonLineageHash`, segmentation, the proof matrix, and the final review |
| `sentences` | The presentation layer: hero verdict, supporting sentences, at a glance, and zoom |
| `sentenceReceipt` | The sentence-layer receipt and its hash |
| `spanAttribution` | Whether sentence-level span attribution is available |

A non-claimable draft returns `success: true`, `claimability: "NON_CLAIMABLE"`,
`claimabilityDecision`, `claimabilityReceipt`, and `spanAttribution`.

Errors return `{ "success": false, "error": "..." }`:

| Status | `error` | When |
| --- | --- | --- |
| 400 | `Missing required field: text` | `text` is missing, empty, whitespace, or not a string |
| 400 | `Invalid JSON body` | The body is not valid UTF-8 JSON |
| 401 | `Unauthorized` | `WRITE_ENGINE_KEY` is set and the request has no matching bearer token |
| 413 | `Request body exceeds 1 MB` | The body is larger than 1,048,576 bytes |
| 500 | `Relay execution failed: ...` | The relay reported a failure |
| 500 | `Internal engine failure` | The engine threw an exception |

## Verify it yourself

| Command | Proves |
| --- | --- |
| `npm test` | The complete suite passes: 145 suites and 1,601 tests at release, covering all twelve doctrines, the relay, replay, trace, receipts, the narrative layer, finding families, claimability, the adversarial library, and the HTTP route |
| `npm run test:determinism` | Six fixed drafts give byte-identical responses three times in each of two separate processes, equal to the hashes committed in `tests/release/determinism-expected.json` |
| `npm run verify:release` | All 1,225 engine files are byte-identical to the source commit recorded in `RELEASE_MANIFEST.json` |
| `npm run assert:public-boundary` | Excluded material, environment files, credentials, private addresses, symlinks, and generated output are absent |
| `npm run typecheck` | The engine and application pass strict TypeScript |

## Project layout

| Path | Contents |
| --- | --- |
| `src/verification` | The verification engine: the twelve doctrines, relay runtime, replay, trace, canonical serialization, batons, receipts, invariants, reason codes, and the adversarial library |
| `src/narrative` | Sentence segmentation, finding-family detectors and registry, and the presentation and sentence-receipt layer |
| `src/application` | `handleWriteAnalyze`, the response pipeline, and the claimability gate |
| `src/focus/admin/*-lab/textTo*Input.ts` | The eight text-to-doctrine-input converters the relay uses, kept at their original paths |
| `src/scoring`, `src/engine`, `src/doctrine`, `src/domain`, `src/lib`, `src/config` | Scoring primitives, engine helpers, doctrine registry entries, domain types, write-analyze view models, and version constants |
| `app`, `components` | The Next.js workspace and the `POST /api/write-analyze` route |
| `lib/writeAnalyzeHttp.ts` | The HTTP adapter: request parsing, the optional bearer gate, and the size limit |
| `tests` | The engine suite and the release tests in `tests/release` |
| `scripts` | Determinism check, release verification, the public-boundary guard, and the Next.js launcher that turns off usage telemetry |
| `docs/architecture` | The logic standard, schema, invariants, serialization, receipt, and trace documents |

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Development server on port 3003 |
| `npm run build` | Production build |
| `npm start` | Production server on port 3003 |
| `npm test` | The complete engine and API suite |
| `npm run test:determinism` | Repeat-run byte identity against committed hashes |
| `npm run verify:release` | Engine files against the release manifest |
| `npm run assert:public-boundary` | Public-boundary guard |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint |

## Contributing

Every behavior change must come with deterministic fixtures. When a change alters engine output on
purpose, run `npm run test:determinism -- --update` and commit the new
`tests/release/determinism-expected.json` in the same change, with the reason in the commit message.
A change to an engine file also changes its hash in `RELEASE_MANIFEST.json`, so a modified engine is
always distinguishable from the released one.

## License

GNU Affero General Public License v3.0. See [LICENSE](LICENSE). If you run a modified version of the
Writing Engine as a network service, the AGPL requires you to offer its users the corresponding
source.

Klaritee names, marks, seals, and trade dress are not licensed for branding or endorsement.

Results are engineering analysis of writing structure, not legal, financial, or other professional
advice.
