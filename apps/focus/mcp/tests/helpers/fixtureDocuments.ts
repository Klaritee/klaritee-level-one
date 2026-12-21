/**
 * Test-time document builders.
 *
 * Every input comes from the existing contract fixture tests/fixtures/contracts/saas-msa.txt. The
 * DOCX and PDF copies are built in memory and written into a fresh temporary directory that the
 * caller removes after its tests. No binary fixture exists in the repository.
 *
 * DOCX: a minimal WordprocessingML package, one paragraph per fixture line, packed with the
 * repository's own deterministic ZIP writer (src/shared/ooxml/package.ts).
 *
 * PDF: a minimal PDF 1.4 file with the standard Helvetica font, one text line per fixture line.
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { NS_W, XML_DECL, escapeXmlText, packStoreZip } from "../../../src/shared/ooxml/package";

export const FIXTURE_PATH = join(process.cwd(), "tests", "fixtures", "contracts", "saas-msa.txt");

export function readFixtureText(): string {
  return readFileSync(FIXTURE_PATH, "utf8");
}

const encoder = new TextEncoder();

export function buildDocx(text: string): Uint8Array {
  const paragraphs = text
    .split("\n")
    .map((line) =>
      line.length === 0
        ? "<w:p/>"
        : `<w:p><w:r><w:t xml:space="preserve">${escapeXmlText(line)}</w:t></w:r></w:p>`,
    )
    .join("");
  const contentTypes =
    `${XML_DECL}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>` +
    `</Types>`;
  const rels =
    `${XML_DECL}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>` +
    `</Relationships>`;
  const document = `${XML_DECL}<w:document xmlns:w="${NS_W}"><w:body>${paragraphs}</w:body></w:document>`;
  return packStoreZip([
    { name: "[Content_Types].xml", data: encoder.encode(contentTypes) },
    { name: "_rels/.rels", data: encoder.encode(rels) },
    { name: "word/document.xml", data: encoder.encode(document) },
  ]);
}

function escapePdfString(line: string): string {
  return line.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

const LINES_PER_PAGE = 60;

/** Wide enough that the longest fixture line (795 characters of 9 pt Helvetica) stays on the page:
 * pdf.js drops text drawn outside the page box. */
const PAGE_WIDTH = 6000;

/** ASCII text only. Throws on anything else rather than writing a PDF that misstates the text. */
export function buildPdf(text: string): Uint8Array {
  if (/[^\x20-\x7E\n]/.test(text)) throw new Error("buildPdf accepts printable ASCII and newlines only");
  const lines = text.split("\n");
  const pages: string[][] = [];
  for (let i = 0; i < lines.length; i += LINES_PER_PAGE) pages.push(lines.slice(i, i + LINES_PER_PAGE));

  // Object numbers: 1 catalog, 2 page tree, 3 font, then a page and a content stream per page.
  const objects: string[] = [];
  const pageIds = pages.map((_, index) => 4 + index * 2);
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`;
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  pages.forEach((pageLines, index) => {
    const pageId = pageIds[index];
    const contentId = pageId + 1;
    const body = pageLines
      .map((line, lineIndex) => `BT /F1 9 Tf 36 ${780 - lineIndex * 12} Td (${escapePdfString(line)}) Tj ET`)
      .join("\n");
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} 792] ` +
      `/Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] = `<< /Length ${Buffer.byteLength(body, "latin1")} >>\nstream\n${body}\nendstream`;
  });

  let output = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = Buffer.byteLength(output, "latin1");
    output += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(output, "latin1");
  output += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) {
    output += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  output += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(output, "latin1"));
}

export type FixtureDirectory = {
  root: string;
  txt: string;
  md: string;
  docx: string;
  pdf: string;
  text: string;
  cleanup: () => void;
};

/** Write TXT, MD, DOCX and PDF copies of the fixture into a new temporary directory. */
export function createFixtureDirectory(prefix = "focus-mcp-"): FixtureDirectory {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const text = readFixtureText();
  const paths = {
    txt: join(root, "contract.txt"),
    md: join(root, "contract.md"),
    docx: join(root, "contract.docx"),
    pdf: join(root, "contract.pdf"),
  };
  writeFileSync(paths.txt, text, "utf8");
  writeFileSync(paths.md, text, "utf8");
  writeFileSync(paths.docx, buildDocx(text));
  writeFileSync(paths.pdf, buildPdf(text));
  return { root, ...paths, text, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}
