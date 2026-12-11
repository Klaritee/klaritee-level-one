import { canonicalJson } from '../../../core/canonicalize.js';
import { sha256Hex } from '../../../core/hash.js';

export function createTapFileId(relativePath: string, hash: string): string {
  return `TAP_FILE_${sha256Hex(`${relativePath}:${hash}`)}`;
}

export function createTapContractId(title: string): string {
  return `TAP_CONTRACT_${sha256Hex(title)}`;
}

export function createTapCategoryId(categoryName: string): string {
  return `TAP_CAT_${sha256Hex(categoryName)}`;
}

export function createTapReferenceId(contractId: string, qaId: string): string {
  return `TAP_REF_${sha256Hex(`${contractId}:${qaId}`)}`;
}

export function createTapPrimitiveSeedId(referenceId: string, text: string): string {
  return `TAP_PRIM_${sha256Hex(`${referenceId}:${text}`)}`;
}

export function createTapImportId(fileHashes: Record<string, string>): string {
  const payload = canonicalJson({ fileHashes: Object.fromEntries(Object.entries(fileHashes).sort(([a], [b]) => a.localeCompare(b))) });
  return `TAP_IMPORT_${sha256Hex(payload)}`;
}
