/**
 * Klaritee Focus — shared document text extraction (Node only).
 *
 * One implementation used by both consumers:
 *   - POST /api/extract-text (app/api/extract-text/route.ts)
 *   - the local MCP adapter (mcp/)
 *
 * Input is a file extension and the file's bytes. Output is the trimmed UTF-8 plaintext, or a
 * failure carrying the HTTP status, a fixed machine code and the fixed user-facing message the
 * extraction route has always returned. Messages never quote the file, its name or its content.
 *
 * PDF through unpdf, DOCX through mammoth, TXT and MD decoded as UTF-8. No engine contact, no
 * scoring, no persistence, no network, no logging. Same bytes and same library versions produce
 * the same text.
 */

import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

/** 10 MB, the limit the extraction route has always enforced. */
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;

export const SUPPORTED_DOCUMENT_EXTENSIONS = ["pdf", "docx", "txt", "md"] as const;

export type SupportedDocumentExtension = (typeof SUPPORTED_DOCUMENT_EXTENSIONS)[number];

export type DocumentExtractionFailureCode =
  | "EMPTY_FILE"
  | "FILE_TOO_LARGE"
  | "PDF_PARSE_FAILED"
  | "PDF_NO_TEXT"
  | "DOCX_PARSE_FAILED"
  | "DOCX_NO_TEXT"
  | "LEGACY_DOC_UNSUPPORTED"
  | "UNSUPPORTED_FILE_TYPE"
  | "EXTRACTION_FAILED";

export type DocumentExtractionSuccess = {
  ok: true;
  text: string;
  chars: number;
  /** Present for PDF only. */
  pages?: number;
};

export type DocumentExtractionFailure = {
  ok: false;
  status: 400 | 422 | 500;
  code: DocumentExtractionFailureCode;
  error: string;
};

export type DocumentExtractionResult = DocumentExtractionSuccess | DocumentExtractionFailure;

/** The fixed messages. Kept byte-identical to the messages the extraction route returned. */
export const EXTRACTION_MESSAGES = {
  emptyFile: "File is empty.",
  fileTooLarge: "File too large. Maximum size is 10MB.",
  pdfParseFailed: "Failed to parse PDF. The file may be corrupted or password-protected.",
  pdfNoText:
    "Could not extract text from this PDF. It may be a scanned image. Only text-based PDFs are supported.",
  docxParseFailed: "Failed to parse document. The file may be corrupted.",
  docxNoText: "Could not extract text from this document. It may be empty or contain only images.",
  legacyDoc: "Legacy .doc format is not supported. Please save as .docx and re-upload.",
  unsupported: "Unsupported file type. Please upload a .pdf, .docx, .txt, or .md file.",
  unexpected: "An unexpected error occurred while processing the file.",
} as const;

function fail(
  status: DocumentExtractionFailure["status"],
  code: DocumentExtractionFailureCode,
  error: string,
): DocumentExtractionFailure {
  return { ok: false, status, code, error };
}

/** Lower-case extension after the last dot, or "" when there is none. Same rule as the route. */
export function documentExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot === -1) return "";
  return filename.slice(dot + 1).toLowerCase();
}

export function isSupportedDocumentExtension(extension: string): extension is SupportedDocumentExtension {
  return (SUPPORTED_DOCUMENT_EXTENSIONS as readonly string[]).includes(extension);
}

async function extractPdf(bytes: Uint8Array): Promise<DocumentExtractionResult> {
  let pdf;
  try {
    // A copy: pdf.js may take ownership of the array it is given.
    pdf = await getDocumentProxy(new Uint8Array(bytes));
  } catch {
    return fail(422, "PDF_PARSE_FAILED", EXTRACTION_MESSAGES.pdfParseFailed);
  }

  let pdfText = "";
  let pages: number | undefined;
  try {
    const result = await extractText(pdf, { mergePages: true });
    const rawText: unknown = result.text;
    pdfText =
      typeof rawText === "string" ? rawText : Array.isArray(rawText) ? rawText.join("\n") : "";
    pages = result.totalPages;
  } catch {
    return fail(422, "PDF_PARSE_FAILED", EXTRACTION_MESSAGES.pdfParseFailed);
  }

  const trimmed = pdfText.trim();
  if (trimmed.length === 0) return fail(422, "PDF_NO_TEXT", EXTRACTION_MESSAGES.pdfNoText);
  return pages === undefined
    ? { ok: true, text: trimmed, chars: trimmed.length }
    : { ok: true, text: trimmed, chars: trimmed.length, pages };
}

async function extractDocx(bytes: Uint8Array): Promise<DocumentExtractionResult> {
  let docxText = "";
  try {
    const result = await mammoth.extractRawText({ buffer: Buffer.from(bytes) });
    docxText = result.value || "";
  } catch {
    return fail(422, "DOCX_PARSE_FAILED", EXTRACTION_MESSAGES.docxParseFailed);
  }

  const trimmed = docxText.trim();
  if (trimmed.length === 0) return fail(422, "DOCX_NO_TEXT", EXTRACTION_MESSAGES.docxNoText);
  return { ok: true, text: trimmed, chars: trimmed.length };
}

function extractPlainText(bytes: Uint8Array): DocumentExtractionResult {
  const text = Buffer.from(bytes).toString("utf-8").trim();
  if (text.length === 0) return fail(422, "EMPTY_FILE", EXTRACTION_MESSAGES.emptyFile);
  return { ok: true, text, chars: text.length };
}

/**
 * Extract plaintext from one document.
 *
 * Never throws. Every failure is returned with the status, code and fixed message the extraction
 * route uses.
 */
export async function extractDocumentText(input: {
  extension: string;
  bytes: Uint8Array;
}): Promise<DocumentExtractionResult> {
  const { extension, bytes } = input;

  if (bytes.byteLength === 0) return fail(400, "EMPTY_FILE", EXTRACTION_MESSAGES.emptyFile);
  if (bytes.byteLength > MAX_DOCUMENT_BYTES) {
    return fail(400, "FILE_TOO_LARGE", EXTRACTION_MESSAGES.fileTooLarge);
  }

  try {
    if (extension === "pdf") return await extractPdf(bytes);
    if (extension === "docx") return await extractDocx(bytes);
    if (extension === "doc") return fail(422, "LEGACY_DOC_UNSUPPORTED", EXTRACTION_MESSAGES.legacyDoc);
    if (extension === "txt" || extension === "md") return extractPlainText(bytes);
    return fail(400, "UNSUPPORTED_FILE_TYPE", EXTRACTION_MESSAGES.unsupported);
  } catch {
    return fail(500, "EXTRACTION_FAILED", EXTRACTION_MESSAGES.unexpected);
  }
}
