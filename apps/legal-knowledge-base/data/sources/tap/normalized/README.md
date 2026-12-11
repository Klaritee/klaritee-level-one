This folder contains the committed TAP runtime derived from CUAD v1. Do not edit these files by hand.

- runtime/ — runtime manifest, categories, primitives, contracts, and indexes. runtime/references/ is created by `npm run runtime:hydrate` and is not committed.
- runtime-normalized/references/ — the 42 reference shards without normalizedContext and rawContext.
- runtime.sha256 — SHA-256 of every file of the hydrated runtime.
- LICENSE-DATA.md — CUAD v1 attribution and license (CC BY 4.0).

The import pipeline does not write here. Fixture builds go to ../fixtures/, raw-corpus builds to ../build/.
