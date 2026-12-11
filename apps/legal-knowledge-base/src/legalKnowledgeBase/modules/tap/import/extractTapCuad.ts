import fs, { type FileHandle } from 'fs/promises';
import path from 'path';
import { canonicalJson } from '../../../core/canonicalize.js';
import { sha256Hex } from '../../../core/hash.js';
import { createTapImportId, createTapFileId } from '../engine/tapFingerprint.js';
import { buildTapCorpus } from './buildTapIndexes.js';
import { normalizeTapDocument } from './normalizeTapText.js';
import { validateTapCorpus } from './validateTapCorpus.js';
import type { RawCuadDocument, TapLookupIndex, TapSpanIndex } from '../types.js';

const ROOT = process.cwd();
const TAP_RAW_ROOT = path.join(ROOT, 'data', 'sources', 'tap', 'raw');
const TAP_FIXTURE_ROOT = path.join(ROOT, 'data', 'sources', 'tap', 'fixtures', 'cuad');
const TAP_NORMALIZED_ROOT = path.join(ROOT, 'data', 'sources', 'tap', 'normalized');

const REQUIRED_FILES = [
  'CUAD_v1.json',
  'CUAD_v1_README.txt',
  'master_clauses.csv'
];

async function ensureFolderExists(folder: string): Promise<void> {
  await fs.mkdir(folder, { recursive: true });
}

async function fileHash(filePath: string): Promise<string> {
  const buffer = await fs.readFile(filePath);
  return sha256Hex(buffer);
}

async function listFilesRecursive(folder: string): Promise<string[]> {
  const entries = await fs.readdir(folder, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const candidate = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      results.push(...await listFilesRecursive(candidate));
    } else if (entry.isFile()) {
      results.push(candidate);
    }
  }
  return results.sort();
}

function normalizeFileName(value: string): string {
  return value
    .replace(/[:\\/*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
}

async function loadRequiredFiles(rawRoot: string): Promise<Record<string, string>> {
  const fileHashes: Record<string, string> = {};
  for (const fileName of REQUIRED_FILES) {
    const filePath = path.join(rawRoot, fileName);
    await fs.access(filePath);
    fileHashes[fileName] = await fileHash(filePath);
  }
  return fileHashes;
}

async function hasRequiredFiles(folder: string): Promise<boolean> {
  try {
    await Promise.all(REQUIRED_FILES.map((fileName) => fs.access(path.join(folder, fileName))));
    return true;
  } catch (error) {
    const err = error as { code?: string };
    if (err.code === 'ENOENT') {
      return false;
    }
    throw error;
  }
}

async function resolveTapRawRoot(): Promise<string> {
  if (await hasRequiredFiles(TAP_RAW_ROOT)) {
    return TAP_RAW_ROOT;
  }
  if (await hasRequiredFiles(TAP_FIXTURE_ROOT)) {
    return TAP_FIXTURE_ROOT;
  }
  throw new Error(`Missing CUAD raw files. Add ${REQUIRED_FILES.join(', ')} to ${TAP_RAW_ROOT}, or keep the tiny fixture at ${TAP_FIXTURE_ROOT} for smoke tests.`);
}

async function loadRawCuad(rawRoot: string): Promise<RawCuadDocument[]> {
  const content = await fs.readFile(path.join(rawRoot, 'CUAD_v1.json'), 'utf8');
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed.data)) {
    throw new Error('CUAD_v1.json must contain a top-level data array.');
  }
  return parsed.data as RawCuadDocument[];
}

async function loadTextFiles(rawRoot: string): Promise<Record<string, string>> {
  const source = path.join(rawRoot, 'full_contract_txt');
  const files = await listFilesRecursive(source);
  const contents: Record<string, string> = {};
  for (const filePath of files) {
    if (path.extname(filePath).toLowerCase() !== '.txt') {
      continue;
    }
    const relative = path.relative(source, filePath);
    contents[relative] = await fs.readFile(filePath, 'utf8');
  }
  return contents;
}

async function loadXlsxFiles(rawRoot: string): Promise<string[]> {
  const folder = path.join(rawRoot, 'label_group_xlsx');
  try {
    const files = await listFilesRecursive(folder);
    return files
      .filter((filePath) => path.extname(filePath).toLowerCase() === '.xlsx')
      .map((filePath) => path.relative(folder, filePath))
      .sort();
  } catch (error) {
    const err = error as { code?: string };
    if (err.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

async function loadPdfFiles(rawRoot: string): Promise<string[]> {
  const folder = path.join(rawRoot, 'full_contract_pdf');
  try {
    const files = await listFilesRecursive(folder);
    return files.map((filePath) => path.relative(rawRoot, filePath)).sort();
  } catch (error) {
    const err = error as { code?: string };
    if (err.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

function findTextFileForTitle(title: string, fileNames: string[]): string | undefined {
  const exactCandidate = `${title}.txt`;
  if (fileNames.includes(exactCandidate)) {
    return exactCandidate;
  }
  const normalizedTarget = normalizeFileName(exactCandidate).toLowerCase();
  return fileNames.find((fileName) => normalizeFileName(fileName).toLowerCase() === normalizedTarget);
}

async function collectFileHashes(fileNames: string[], rootFolder: string): Promise<Record<string, string>> {
  const hashes: Record<string, string> = {};
  for (const fileName of fileNames) {
    const filePath = path.join(rootFolder, fileName);
    hashes[fileName] = await fileHash(filePath);
  }
  return hashes;
}

function indentJson(json: string, spaces: number): string {
  const padding = ' '.repeat(spaces);
  return json
    .trimEnd()
    .split('\n')
    .map((line) => `${padding}${line}`)
    .join('\n');
}

async function writeCanonicalValue(filePath: string, value: unknown): Promise<void> {
  await fs.writeFile(filePath, canonicalJson(value), 'utf8');
}

async function writeCanonicalArray(filePath: string, values: unknown[]): Promise<void> {
  const file = await fs.open(filePath, 'w');
  try {
    await file.write('[\n');
    for (const [index, value] of values.entries()) {
      await file.write(indentJson(canonicalJson(value), 2));
      await file.write(index === values.length - 1 ? '\n' : ',\n');
    }
    await file.write(']\n');
  } finally {
    await file.close();
  }
}

async function writeCanonicalSpanIndex(filePath: string, spanIndex: TapSpanIndex): Promise<void> {
  const file = await fs.open(filePath, 'w');
  try {
    await file.write('{\n  "spans": [\n');
    for (const [index, span] of spanIndex.spans.entries()) {
      await file.write(indentJson(canonicalJson(span), 4));
      await file.write(index === spanIndex.spans.length - 1 ? '\n' : ',\n');
    }
    await file.write('  ]\n}\n');
  } finally {
    await file.close();
  }
}

async function writeStringArrayMap(file: FileHandle, value: Record<string, string[]>, spaces: number): Promise<void> {
  const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
  for (const [entryIndex, [key, ids]] of entries.entries()) {
    await file.write(`${' '.repeat(spaces)}${JSON.stringify(key)}: [\n`);
    for (const [idIndex, id] of ids.entries()) {
      await file.write(`${' '.repeat(spaces + 2)}${JSON.stringify(id)}${idIndex === ids.length - 1 ? '\n' : ',\n'}`);
    }
    await file.write(`${' '.repeat(spaces)}]${entryIndex === entries.length - 1 ? '\n' : ',\n'}`);
  }
}

async function writeStringMap(file: FileHandle, value: Record<string, string>, spaces: number): Promise<void> {
  const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
  for (const [index, [key, question]] of entries.entries()) {
    await file.write(`${' '.repeat(spaces)}${JSON.stringify(key)}: ${JSON.stringify(question)}${index === entries.length - 1 ? '\n' : ',\n'}`);
  }
}

async function writeCanonicalLookupIndex(filePath: string, lookupIndex: TapLookupIndex): Promise<void> {
  const file = await fs.open(filePath, 'w');
  try {
    await file.write('{\n  "byCategory": {\n');
    await writeStringArrayMap(file, lookupIndex.byCategory, 4);
    await file.write('  },\n  "byContract": {\n');
    await writeStringArrayMap(file, lookupIndex.byContract, 4);
    await file.write('  },\n  "byQuestion": {\n');
    await writeStringMap(file, lookupIndex.byQuestion, 4);
    await file.write('  }\n}\n');
  } finally {
    await file.close();
  }
}

async function main(): Promise<void> {
  await ensureFolderExists(TAP_NORMALIZED_ROOT);

  const rawRoot = await resolveTapRawRoot();
  const usingFixture = rawRoot === TAP_FIXTURE_ROOT;
  const fileHashes = await loadRequiredFiles(rawRoot);
  const rawCuad = await loadRawCuad(rawRoot);
  const textFiles = await loadTextFiles(rawRoot);
  const xlsxFileNames = await loadXlsxFiles(rawRoot);
  const pdfFiles = await loadPdfFiles(rawRoot);
  const readmeText = await fs.readFile(path.join(rawRoot, 'CUAD_v1_README.txt'), 'utf8');
  const masterClauses = await fs.readFile(path.join(rawRoot, 'master_clauses.csv'), 'utf8');

  const textFileNames = Object.keys(textFiles).sort();
  const textHashes = await collectFileHashes(textFileNames, path.join(rawRoot, 'full_contract_txt'));
  const pdfHashes = await collectFileHashes(pdfFiles, path.join(rawRoot));
  const xlsxHashes = await collectFileHashes(xlsxFileNames, path.join(rawRoot, 'label_group_xlsx'));

  const allFileHashes: Record<string, string> = {
    ...fileHashes,
    ...Object.fromEntries(Object.keys(textHashes).sort().map((name) => [`full_contract_txt/${name}`, textHashes[name]])),
    ...Object.fromEntries(pdfFiles.sort().map((name) => [`${name}`, pdfHashes[name]])),
    ...Object.fromEntries(xlsxFileNames.map((name) => [`label_group_xlsx/${name}`, xlsxHashes[name]]))
  };

  const importId = createTapImportId(allFileHashes);
  const fileMetadata = Object.fromEntries(
    Object.entries(allFileHashes).map(([relativePath, hash]) => [
      relativePath,
      {
        fileId: createTapFileId(relativePath, hash),
        relativePath,
        hash
      }
    ] as const)
  );

  const normalizedDocuments = rawCuad.map((rawDocument) => {
    const contractId = `TAP_CONTRACT_${sha256Hex(rawDocument.title)}`;
    const matchingTextFile = findTextFileForTitle(rawDocument.title, textFileNames);
    const rawText = matchingTextFile ? textFiles[matchingTextFile] : rawDocument.paragraphs.map((paragraph) => paragraph.context).join('\n\n');
    return normalizeTapDocument(contractId, rawDocument.title, rawDocument.paragraphs, rawText, matchingTextFile);
  });

  const corpus = buildTapCorpus({
    importId,
    version: 'CUAD_v1',
    normalizedDocuments,
    xlsxFileNames,
    pdfFiles,
    fileMetadata,
    readmeText,
    masterClauses
  });

  const validation = validateTapCorpus(corpus);

  const outputFiles = {
    tapCorpusManifest: path.join(TAP_NORMALIZED_ROOT, 'tapCorpusManifest.json'),
    tapCategories: path.join(TAP_NORMALIZED_ROOT, 'tapCategories.json'),
    tapContracts: path.join(TAP_NORMALIZED_ROOT, 'tapContracts.json'),
    tapReferences: path.join(TAP_NORMALIZED_ROOT, 'tapReferences.json'),
    tapPrimitiveSeed: path.join(TAP_NORMALIZED_ROOT, 'tapPrimitiveSeed.json'),
    tapSpanIndex: path.join(TAP_NORMALIZED_ROOT, 'tapSpanIndex.json'),
    tapLookupIndex: path.join(TAP_NORMALIZED_ROOT, 'tapLookupIndex.json'),
    tapValidationReport: path.join(TAP_NORMALIZED_ROOT, 'tapValidationReport.json')
  };

  await writeCanonicalValue(outputFiles.tapCorpusManifest, corpus.manifest);
  await writeCanonicalArray(outputFiles.tapCategories, corpus.categories);
  await writeCanonicalArray(outputFiles.tapContracts, corpus.contracts);
  await writeCanonicalArray(outputFiles.tapReferences, corpus.references);
  await writeCanonicalArray(outputFiles.tapPrimitiveSeed, corpus.primitives);
  await writeCanonicalSpanIndex(outputFiles.tapSpanIndex, corpus.spanIndex);
  await writeCanonicalLookupIndex(outputFiles.tapLookupIndex, corpus.lookupIndex);
  await writeCanonicalValue(outputFiles.tapValidationReport, validation);

  console.log('TAP import completed.');
  if (usingFixture) {
    console.log(`Used tiny CUAD fixture because full raw files were not found in ${TAP_RAW_ROOT}.`);
  }
  console.log('Import ID:', importId);
  console.log('Validation issues:', validation.issues.length);
}

main().catch((error) => {
  console.error('TAP import failed:', error);
  process.exit(1);
});
