import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

import {
  EXTRACTION_MESSAGES,
  MAX_DOCUMENT_BYTES,
  SUPPORTED_DOCUMENT_EXTENSIONS,
  documentExtension,
  extractDocumentText,
  isSupportedDocumentExtension,
  type DocumentExtractionResult,
} from "../../lib/documentExtraction/extractDocumentText";
import { buildDocx, buildPdf, readFixtureText } from "./helpers/fixtureDocuments";

/**
 * The shared extraction module used by POST /api/extract-text and by the MCP file tool. Inputs
 * are the existing contract fixture and copies of it built at test time.
 */

const encoder = new TextEncoder();
let fixture: string;
let docxBytes: Uint8Array;
let pdfBytes: Uint8Array;

before(() => {
  fixture = readFixtureText();
  docxBytes = buildDocx(fixture);
  pdfBytes = buildPdf(fixture);
});

function expectSuccess(result: DocumentExtractionResult) {
  if (!result.ok) assert.fail(`expected success, got ${result.code}`);
  return result;
}

function expectFailure(result: DocumentExtractionResult) {
  if (result.ok) assert.fail("expected failure");
  return result;
}

/** Whitespace-free comparison: PDF and DOCX extraction change layout whitespace by nature. */
const squash = (text: string) => text.replace(/\s+/g, "");

describe("supported formats", () => {
  it("extracts TXT as the exact UTF-8 text, trimmed", async () => {
    const result = expectSuccess(await extractDocumentText({ extension: "txt", bytes: encoder.encode(fixture) }));
    assert.equal(result.text, fixture.trim());
    assert.equal(result.text, fixture, "the fixture has no surrounding whitespace");
    assert.equal(result.chars, fixture.length);
    assert.equal("pages" in result, false);
  });

  it("extracts MD exactly as TXT", async () => {
    const result = expectSuccess(await extractDocumentText({ extension: "md", bytes: encoder.encode(fixture) }));
    assert.equal(result.text, fixture);
  });

  it("trims surrounding whitespace from TXT, as the route always has", async () => {
    const result = expectSuccess(
      await extractDocumentText({ extension: "txt", bytes: encoder.encode(`\n\n  ${fixture}  \n`) }),
    );
    assert.equal(result.text, fixture);
  });

  it("extracts DOCX with every fixture character in order", async () => {
    const result = expectSuccess(await extractDocumentText({ extension: "docx", bytes: docxBytes }));
    assert.equal(squash(result.text), squash(fixture));
    assert.equal(result.chars, result.text.length);
    assert.equal("pages" in result, false);
  });

  it("extracts PDF with every fixture character in order and reports the page count", async () => {
    const result = expectSuccess(await extractDocumentText({ extension: "pdf", bytes: pdfBytes }));
    assert.equal(squash(result.text), squash(fixture));
    assert.equal(result.chars, result.text.length);
    assert.equal(result.pages, Math.ceil(fixture.split("\n").length / 60));
  });

  it("produces identical text for identical bytes on repeated runs", async () => {
    for (const [extension, bytes] of [
      ["txt", encoder.encode(fixture)],
      ["docx", docxBytes],
      ["pdf", pdfBytes],
    ] as const) {
      const first = expectSuccess(await extractDocumentText({ extension, bytes }));
      for (let i = 0; i < 3; i += 1) {
        const again = expectSuccess(await extractDocumentText({ extension, bytes }));
        assert.deepEqual(again, first, `${extension} run ${i + 2} differs`);
      }
    }
  });

  it("does not modify the caller's bytes", async () => {
    const copy = new Uint8Array(pdfBytes);
    await extractDocumentText({ extension: "pdf", bytes: pdfBytes });
    assert.deepEqual(pdfBytes, copy);
  });
});

describe("refusals carry the route's status and fixed message", () => {
  it("refuses empty bytes", async () => {
    const result = expectFailure(await extractDocumentText({ extension: "txt", bytes: new Uint8Array(0) }));
    assert.deepEqual(result, { ok: false, status: 400, code: "EMPTY_FILE", error: EXTRACTION_MESSAGES.emptyFile });
  });

  it("refuses whitespace-only text with 422, as the route always has", async () => {
    const result = expectFailure(await extractDocumentText({ extension: "md", bytes: encoder.encode(" \n\t ") }));
    assert.deepEqual(result, { ok: false, status: 422, code: "EMPTY_FILE", error: EXTRACTION_MESSAGES.emptyFile });
  });

  it("refuses more than 10 MB and accepts exactly 10 MB", async () => {
    const over = expectFailure(
      await extractDocumentText({ extension: "txt", bytes: new Uint8Array(MAX_DOCUMENT_BYTES + 1).fill(0x61) }),
    );
    assert.deepEqual(over, { ok: false, status: 400, code: "FILE_TOO_LARGE", error: EXTRACTION_MESSAGES.fileTooLarge });
    const exact = expectSuccess(
      await extractDocumentText({ extension: "txt", bytes: new Uint8Array(MAX_DOCUMENT_BYTES).fill(0x61) }),
    );
    assert.equal(exact.chars, MAX_DOCUMENT_BYTES);
  });

  it("refuses legacy .doc", async () => {
    const result = expectFailure(await extractDocumentText({ extension: "doc", bytes: encoder.encode("x") }));
    assert.deepEqual(result, { ok: false, status: 422, code: "LEGACY_DOC_UNSUPPORTED", error: EXTRACTION_MESSAGES.legacyDoc });
  });

  it("refuses unsupported and missing extensions", async () => {
    for (const extension of ["exe", "html", "rtf", ""]) {
      const result = expectFailure(await extractDocumentText({ extension, bytes: encoder.encode("x") }));
      assert.deepEqual(result, { ok: false, status: 400, code: "UNSUPPORTED_FILE_TYPE", error: EXTRACTION_MESSAGES.unsupported });
    }
  });

  it("refuses a corrupt PDF", async () => {
    const result = expectFailure(
      await extractDocumentText({ extension: "pdf", bytes: encoder.encode("%PDF-1.4 not really a pdf") }),
    );
    assert.equal(result.status, 422);
    assert.equal(result.code, "PDF_PARSE_FAILED");
    assert.equal(result.error, EXTRACTION_MESSAGES.pdfParseFailed);
  });

  it("refuses a PDF with no text", async () => {
    const result = expectFailure(await extractDocumentText({ extension: "pdf", bytes: buildPdf("") }));
    assert.deepEqual(result, { ok: false, status: 422, code: "PDF_NO_TEXT", error: EXTRACTION_MESSAGES.pdfNoText });
  });

  it("refuses a corrupt DOCX", async () => {
    const result = expectFailure(await extractDocumentText({ extension: "docx", bytes: encoder.encode("PK not a zip") }));
    assert.deepEqual(result, { ok: false, status: 422, code: "DOCX_PARSE_FAILED", error: EXTRACTION_MESSAGES.docxParseFailed });
  });

  it("refuses a DOCX with no text", async () => {
    const result = expectFailure(await extractDocumentText({ extension: "docx", bytes: buildDocx("") }));
    assert.deepEqual(result, { ok: false, status: 422, code: "DOCX_NO_TEXT", error: EXTRACTION_MESSAGES.docxNoText });
  });

  it("never quotes document content in a refusal", async () => {
    const sentinel = "CONFIDENTIAL-SENTINEL-7f3a";
    for (const [extension, bytes] of [
      ["pdf", encoder.encode(`%PDF-1.4 ${sentinel}`)],
      ["docx", encoder.encode(`PK ${sentinel}`)],
      ["exe", encoder.encode(sentinel)],
    ] as const) {
      const result = expectFailure(await extractDocumentText({ extension, bytes }));
      assert.equal(JSON.stringify(result).includes(sentinel), false);
      assert.ok((Object.values(EXTRACTION_MESSAGES) as string[]).includes(result.error));
    }
  });
});

describe("extension helpers", () => {
  it("reads the lower-case extension after the last dot", () => {
    assert.equal(documentExtension("Contract.PDF"), "pdf");
    assert.equal(documentExtension("a.b.docx"), "docx");
    assert.equal(documentExtension("README"), "");
    assert.equal(documentExtension("trailing."), "");
  });

  it("supports exactly pdf, docx, txt and md", () => {
    assert.deepEqual([...SUPPORTED_DOCUMENT_EXTENSIONS], ["pdf", "docx", "txt", "md"]);
    assert.equal(isSupportedDocumentExtension("doc"), false);
    assert.equal(isSupportedDocumentExtension("md"), true);
  });
});

after(() => {
  // Nothing written to disk by this file.
});
