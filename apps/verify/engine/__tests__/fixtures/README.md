# Test Fixtures

Golden fixture smoke suite for the executive evaluation engine. Each fixture
exercises a specific detector behavior or suppression path.

## Fixtures

| File | Tests |
|------|-------|
| `clean-short.txt` | Benign board memo with no flags — baseline PASS fixture |
| `buried-hedge.txt` | Hedged language buried after strong opening claims — tests extractability and hedge discount |
| `multi-contradiction.txt` | Multiple divisions with opposing performance signals — tests contradiction detection and reconciliation |
| `table-bullets.txt` | Tabular financial data with bullet-point metrics — tests TABLE_DATA role suppression |
| `low-confidence-edge.txt` | Neutral internal memo near detection thresholds — tests that low-confidence signals stay below flagging |
| `multi-detector-collision.txt` | Aggressive pitch triggering superlative, urgency, source opacity, and consensus detectors simultaneously |
| `qualifier-suppression.txt` | Contradictions with explicit reconciliation phrases — tests qualifier and reconciliation suppression |
| `financial-suppression.txt` | Standard financial reporting with precise figures — tests author-own-org and standard-metric suppression |

## Adding fixtures

If adding a new detector, add at least one fixture that triggers it.

1. Create a `.txt` file in this directory with realistic prose that exercises the detector.
2. Run the golden capture script to generate the corresponding `.json` in `golden/`.
3. Review the golden output, then commit both files.
