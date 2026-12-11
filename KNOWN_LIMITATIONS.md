# Known limitations

Level One is a historical baseline, not a calibrated production release.

- Checkpoint V0 uses compact formula and lexicon logic. It does not issue a cryptographic receipt.
- Verify Reference is an early general document engine. Detector behavior varies by document type and has not been calibrated to the current Klaritee standards.
- Contracts Reference intentionally activates the original 37-detector set. It does not include later detector generations, current calibration work, or current proprietary systems.
- File extraction supports the included text, PDF, and DOCX paths but formatting-heavy source documents can lose visual structure during extraction.
- Analysis is deterministic for identical normalized text, engine version, and options. Different Unicode normalization, line endings, extraction libraries, or options are different inputs.
- Receipt time and runtime duration are fixed metadata in Level One so identical runs remain byte-for-byte serializable.
- The optional historical LLM enrichment code remains visible for study, but public endpoints disable it and the applications do not require external model calls.
- The Legal Knowledge Base release ships with a small synthetic CUAD-compatible fixture. Its matches validate the execution path and do not represent the breadth of the full CUAD corpus.
- Full CUAD data and generated runtime shards are excluded. Developers who add an external corpus are responsible for its license, attribution, storage, and distribution terms.
- Legal Knowledge Base filesystem paths resolve from the application working directory. Run it through the application scripts or set the deployment root to `apps/legal-knowledge-base`.
- Findings are engineering output, not legal, financial, compliance, or professional advice.

The intended use is straightforward: inspect the baseline, reproduce it, identify where it fails, and improve it.
