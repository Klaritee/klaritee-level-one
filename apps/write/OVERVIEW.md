# Klaritee Writing Engine

A deterministic, zero-LLM engine that analyzes writing for rhetorical and structural quality. It runs a fixed 12-doctrine chain, passes a typed baton between each stage, and produces byte-identical output for the same input, including reason codes, sentence-level spans, and a full backward trace.

No language models are used in the decision path. Analysis completes in low double-digit milliseconds on a normal CPU. Nothing is retained.

The engine is headless by design. Send text to `POST /api/write-analyze` and get back canonical, schema-stable JSON with zero UI overhead, or open the optional browser workspace when a person wants to inspect spans and baton handoffs directly.

## What it is good for

- **Pre-send review of outbound writing.**
  Cold emails, follow-ups, support replies, fundraising notes, partnership outreach. The engine reliably flags messages that feel extractive, lack a clear next step, talk past the reader, or carry more friction than value. These signals are consistent across many writing styles.

- **Headless JSON for model training, evaluation, and downstream pipelines.**
  Because every run emits canonical, schema-locked JSON (per-doctrine scores, evidence states, reason codes, exact character-offset spans, baton handoffs, and backward traces), data scientists and ML engineers can feed the output straight into downstream systems as reproducible feature vectors, structured ground-truth labels, evaluation benchmarks, or training and reward signals for classifiers and fine-tuned models without LLM annotation costs or stochastic label drift.

- **Auditability and reproducibility.**
  Every result includes a canonical chain hash, per-hop baton fields, reason-code attributions, and a backward trace. You can replay the exact analysis later and prove what the engine saw. This is useful when you need a record that a communication was reviewed against fixed criteria.

- **Calibration surface for custom standards.**
  The doctrines expose scores, evidence states, and reason codes rather than a single opaque judgment. You can adjust thresholds or band boundaries to match how your team actually wants to evaluate writing, then lock the new behavior with the existing integrity tests.

- **Regression testing for content systems.**
  Store the canonical hash of an approved message. Any later edit that changes the analysis is immediately visible. Useful for macros, templates, or generated sequences that must stay within defined bounds.

- **Training and coaching.**
  Findings are anchored to specific sentences. You can show a writer exactly which line triggered a value-before-ask deficit, a weak outcome, or flattened context instead of giving them a percentage.

## What it is not

It is not an AI-text detector. It does not try to decide whether a human or a model wrote the text. It evaluates rhetorical structure, reciprocity, continuity, positioning, action clarity, and related properties according to fixed doctrines.

It is also not fully calibrated out of the box. The adversarial suite currently detects roughly half of the intended failure cases. The remaining gaps are mostly threshold and evidence-band adjustments rather than missing detectors. If you need the engine to match a precise internal standard, expect to spend time tuning.

## How it works (short version)

1. Text is segmented and normalized.
2. Twelve doctrines run in fixed order (ILS -> RTI -> CTS -> ESG -> OGC -> RPI -> NTI -> FVR -> MTE -> MFDX -> RATH -> MCI).
3. Each doctrine consumes the previous baton, emits its own scores and reason codes, and produces a new baton.
4. The full chain, backward trace, and canonical hashes are returned.
5. A presentation layer turns the results into short, readable sentences and span attributions.

The same input always produces the same output. Changing a doctrine or threshold without updating the contracts will fail the integrity checks.

## Who it is for

- Engineers and startups building high-volume structured communication workflows that need a fast, headless, repeatable quality gate before messages go out.
- Data scientists and ML teams who want deterministic, span-anchored JSON features, evaluation datasets, or structured training signals without paying for or debugging noisy LLM judges.
- Compliance, legal, and audit teams who need an explanation they can store, hash, and replay byte for byte, not a probability.
- People who want to define their own writing standards and enforce them deterministically.
- Anyone who prefers explicit reason codes and traces over model-generated feedback.

If your main question is "was this written by AI?", other tools are a better fit. If your main question is "does this message do the work it needs to do, and can I prove what the analysis found?", this engine is aimed at that problem.

## Current state

The core relay, baton handoff, backward trace, and replay verification are implemented and tested (145 suites, 1,601 tests, plus repeat-run byte-identity and release-manifest verification). An adversarial suite of 31 fixtures exists in `src/verification/adversarial`; detection rate is approximately 46%. See [KNOWN_LIMITATIONS.md](../../KNOWN_LIMITATIONS.md) and `src/verification/adversarial/remediation` for context on the remaining calibration work.

The engine is usable today for the high-frequency signals it already captures reliably (extractive reciprocity, inert action, weak positioning, flat tension, high friction relative to value). Domain-specific tuning makes it more precise.

## License and use

Licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](LICENSE). Running a modified version of the Writing Engine as a network service requires offering its users the corresponding source code under AGPL-3.0.

Klaritee names, marks, seals, and trade dress are not licensed for branding or endorsement.

Contributions that improve calibration, add domain-specific examples, or tighten the adversarial suite are welcome. Structural changes to the doctrine chain or baton contracts should preserve determinism and the existing integrity tests.
