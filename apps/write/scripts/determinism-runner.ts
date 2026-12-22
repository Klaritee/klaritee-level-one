/**
 * Child process for scripts/check-determinism.mjs. Runs every fixture three
 * times in this process, fails if any run differs, and prints the hashes.
 */
import { createHash } from 'crypto';
import { handleWriteAnalyze } from '../src/application/handleWriteAnalyze';
import { DETERMINISM_FIXTURES } from '../tests/release/determinismFixtures';

type Hashes = Record<string, string>;

function hashesFor(text: string): Hashes {
  const result = handleWriteAnalyze(text);
  const serialized = JSON.stringify(result);
  const hashes: Hashes = { responseSha256: createHash('sha256').update(serialized).digest('hex') };
  if (result.success && result.claimability === 'CLAIMABLE') {
    hashes.sourceInputHash = result.data.receipt.sourceInputHash;
    hashes.canonicalChainHash = result.data.receipt.canonicalChainHash;
    hashes.canonicalBatonLineageHash = result.data.receipt.canonicalBatonLineageHash;
    hashes.canonicalTextHash = result.data.receipt.segmentation.canonicalTextHash;
    hashes.sentenceReceiptHash = result.sentenceReceipt.sentenceReceiptHash;
    hashes.replayVerificationPassed = String(result.data.replayVerification.passed);
    hashes.deterministic = String(result.data.deterministic);
  } else if (result.success) {
    hashes.sourceInputHash = result.claimabilityReceipt.sourceInputHash;
    hashes.claimabilityReceiptHash = result.claimabilityReceipt.claimabilityReceiptHash;
  }
  return hashes;
}

const out: Record<string, Hashes> = {};
for (const fixture of DETERMINISM_FIXTURES) {
  const runs = [hashesFor(fixture.text), hashesFor(fixture.text), hashesFor(fixture.text)].map((h) => JSON.stringify(h));
  if (new Set(runs).size !== 1) {
    process.stderr.write(`In-process runs differ for ${fixture.id}\n`);
    process.exit(1);
  }
  out[fixture.id] = JSON.parse(runs[0]) as Hashes;
}
process.stdout.write(JSON.stringify(out));
