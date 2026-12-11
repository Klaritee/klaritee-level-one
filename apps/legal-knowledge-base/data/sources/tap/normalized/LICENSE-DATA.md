# Data license

The TAP runtime in this directory is derived from the Contract Understanding Atticus Dataset (CUAD) v1, created by The Atticus Project.

| | |
| --- | --- |
| Dataset | Contract Understanding Atticus Dataset (CUAD) v1 |
| Creator | The Atticus Project |
| Source | https://doi.org/10.5281/zenodo.4595826 |
| Reference | Dan Hendrycks, Collin Burns, Anya Chen, Spencer Ball. "CUAD: An Expert-Annotated NLP Dataset for Legal Contract Review." 2021. https://arxiv.org/abs/2103.06268 |
| License | Creative Commons Attribution 4.0 International (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/ |

## Changes from the original dataset

The runtime is a derived, re-serialized form of CUAD v1. The Klaritee TAP importer normalized the CUAD records, and the TAP runtime builder split them into per-category, per-primitive, and per-contract files, built lookup indexes, and grouped the 20,910 reference records into 42 shards.

In this repository the reference shards are stored in `runtime-normalized/references/` without their `normalizedContext` and `rawContext` fields. Those fields are exact copies of the `normalizedText` and `rawText` of the contract in `runtime/contracts/<contractId>.json`. `npm run runtime:hydrate` restores them and verifies each rebuilt shard against `runtime.sha256`.

The Atticus Project does not endorse Klaritee or this distribution.

## Scope

| Material | License |
| --- | --- |
| `runtime/`, `runtime-normalized/`, `runtime.sha256` in this directory | CC BY 4.0, as above |
| Application source code in this repository | Apache License 2.0 (see the repository `LICENSE`) |
| Synthetic fixture in `../fixtures/cuad/` | Not CUAD data; distributed with the application under Apache License 2.0 |
