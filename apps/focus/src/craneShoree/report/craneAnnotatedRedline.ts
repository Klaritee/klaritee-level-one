import { issuerInitials } from "../../shared/report/issuer";
/**
 * Crane & Shoree — Annotated Redline (.docx) generator.
 *
 * WHAT THIS PRODUCES
 * A Word document (.docx) containing the analyzed agreement's text verbatim,
 * with each engine-flagged term marked in place (a highlight over ONLY that
 * term's own character span) and its annotation attached as a Word comment
 * anchored to exactly that same span. It is the sealed report and the working
 * redline coming from one run, so it carries the same Analysis ID and the same
 * four SHA-256 hashes as the rest of the Crane & Shoree suite.
 *
 * DESIGN (Route B — hand-assembled OOXML, no dependency)
 * A .docx is an OPC package: a ZIP of XML "parts". We build each part as an XML
 * string, UTF-8 encode it, and pack the parts into a STORE-method (uncompressed)
 * ZIP with a pure-JS CRC-32. Nothing is added to the dependency tree and the
 * whole thing runs in the browser (TextEncoder + a hand-rolled CRC table only;
 * no Node `zlib`). We control every byte, which is what lets the comment ranges
 * line up exactly with the engine's term offsets.
 *
 * MARKING RULES (enforced here, not assumed)
 * - The contract's own text is emitted byte-identical to `sourceText`. We split
 *   the source on "\n" into paragraphs and join runs back with "\n" on read, an
 *   exact round-trip; carriage returns are written as the numeric reference
 *   `&#13;` so an XML parser cannot fold them into "\n".
 * - Each occurrence is marked only across its own [startOffset, endOffset). The
 *   invariant `sourceText.slice(start, end) === matchedText` is re-checked per
 *   occurrence; any occurrence that fails it is SKIPPED (never guessed) and
 *   returned in `skipped` for the caller to surface.
 * - A comment's range (commentRangeStart/commentRangeEnd) wraps exactly that
 *   term span and nothing more; the comment body is the term's annotation.
 *
 * The document part order and the OOXML relationships are documented inline at
 * each part so this stays maintainable without a library to lean on.
 */

import type { CraneReportData, CraneReportFinding } from "./craneReportTypes";
import {
  NS_R,
  NS_W,
  XML_DECL,
  escapeXmlAttr,
  escapeXmlText,
  packStoreZip,
  contentTypesXml,
  documentRelsXml,
  packageRelsXml,
  type ZipEntry,
} from "../../shared/ooxml/package";

// House palette (shared with the rest of the suite).
const GREEN = "2F4531"; // wordmark + rule
const INK = "23211B"; // title
const MUTED = "8B8475"; // sub-line + footer

/** An occurrence that could not be marked because its span failed the invariant. */
export type RedlineSkippedMark = {
  term: string;
  canonicalId: string;
  characterStart: number;
  characterEnd: number;
  /** The matched text the engine recorded for the occurrence. */
  expected: string;
  /** What sourceText.slice(start, end) actually returned. */
  actual: string;
};

export type CraneAnnotatedRedlineDocx = {
  bytes: Uint8Array;
  /** Number of occurrences actually marked (== comment count). */
  markedCount: number;
  skipped: RedlineSkippedMark[];
};

// ── XML text escaping ────────────────────────────────────────────────────────
// ── Annotation composition (approved order; empty fields skipped) ─────────────
/**
 * The comment body for a finding: a short labeled block in the fixed order
 * Plain meaning, Why it matters, Technical, Look nearby for. Any field the term
 * does not carry is omitted — never invented or backfilled.
 */
function annotationFields(finding: CraneReportFinding): Array<[string, string]> {
  const fields: Array<[string, string]> = [];
  const plain = finding.plainEnglishMeaning.trim();
  const why = finding.whatItMeansForYou.trim();
  const technical = finding.technicalMeaning.trim();
  const nearby = finding.inspectNearby
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .join(", ");
  if (plain) fields.push(["Plain meaning", plain]);
  if (why) fields.push(["Why it matters", why]);
  if (technical) fields.push(["Technical", technical]);
  if (nearby) fields.push(["Look nearby for", nearby]);
  return fields;
}

// ── Mark collection ──────────────────────────────────────────────────────────
type Mark = {
  id: number;
  start: number;
  end: number;
  fields: Array<[string, string]>;
};

/**
 * Walk every finding's occurrences, enforce the slice invariant per occurrence,
 * and return the marks to render (sorted by span) plus the skipped list.
 */
function collectMarks(data: CraneReportData, sourceText: string): {
  marks: Mark[];
  skipped: RedlineSkippedMark[];
} {
  const accepted: Array<Omit<Mark, "id">> = [];
  const skipped: RedlineSkippedMark[] = [];

  for (const category of data.categories) {
    for (const finding of category.findings) {
      const fields = annotationFields(finding);
      for (const occ of finding.occurrences) {
        const actual = sourceText.slice(occ.characterStart, occ.characterEnd);
        if (actual !== occ.matchedText) {
          skipped.push({
            term: finding.finding,
            canonicalId: finding.canonicalId,
            characterStart: occ.characterStart,
            characterEnd: occ.characterEnd,
            expected: occ.matchedText,
            actual,
          });
          continue;
        }
        accepted.push({ start: occ.characterStart, end: occ.characterEnd, fields });
      }
    }
  }

  accepted.sort((a, b) => a.start - b.start || a.end - b.end);
  const marks = accepted.map((mark, id) => ({ ...mark, id }));
  return { marks, skipped };
}

// ── word/document.xml body ───────────────────────────────────────────────────
const HIGHLIGHT_RPR = '<w:rPr><w:highlight w:val="yellow"/></w:rPr>';

function textRun(text: string, highlighted: boolean): string {
  const rpr = highlighted ? HIGHLIGHT_RPR : "";
  return `<w:r>${rpr}<w:t xml:space="preserve">${escapeXmlText(text)}</w:t></w:r>`;
}

/** The masthead: the issuer in green capitals over a thin rule, the title, and the muted Analysis id. */
function masthead(analysisId: string, issuer: string): string {
  const wordmark =
    `<w:p><w:pPr><w:spacing w:line="240" w:lineRule="auto" w:after="60"/>` +
    `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="6" w:color="${GREEN}"/></w:pBdr></w:pPr>` +
    `<w:r><w:rPr><w:b/><w:color w:val="${GREEN}"/><w:sz w:val="28"/><w:szCs w:val="28"/><w:spacing w:val="40"/><w:caps/></w:rPr>` +
    `<w:t xml:space="preserve">${escapeXmlText(issuer)}</w:t></w:r></w:p>`;
  const title =
    `<w:p><w:pPr><w:spacing w:before="120" w:after="40" w:line="240" w:lineRule="auto"/></w:pPr>` +
    `<w:r><w:rPr><w:b/><w:color w:val="${INK}"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr>` +
    `<w:t xml:space="preserve">Annotated Redline</w:t></w:r></w:p>`;
  const sub =
    `<w:p><w:pPr><w:spacing w:after="240" w:line="240" w:lineRule="auto"/></w:pPr>` +
    `<w:r><w:rPr><w:color w:val="${MUTED}"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr>` +
    `<w:t xml:space="preserve">Analysis ${escapeXmlText(analysisId)}</w:t></w:r></w:p>`;
  return wordmark + title + sub;
}

/**
 * Emit the contract body as OOXML paragraphs, interleaving comment range marks
 * at exact offsets. "\n" starts a new paragraph; the marked spans carry a
 * yellow highlight; comment ranges wrap only their term span.
 */
function contractBody(sourceText: string, marks: Mark[]): string {
  const out: string[] = [];
  let para: string[] = [];
  const openParagraph = () => {
    para = [];
  };
  const closeParagraph = () => {
    out.push(`<w:p>${para.join("")}</w:p>`);
  };

  // Emit a stretch of source text with a fixed highlight state, breaking a new
  // paragraph at every "\n" so the round-trip join("\n") is byte-exact.
  const emitText = (text: string, highlighted: boolean) => {
    const lines = text.split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      if (i > 0) {
        closeParagraph();
        openParagraph();
      }
      if (lines[i].length > 0) para.push(textRun(lines[i], highlighted));
    }
  };

  type Event = { offset: number; kind: "start" | "end"; id: number };
  const events: Event[] = [];
  for (const mark of marks) {
    events.push({ offset: mark.start, kind: "start", id: mark.id });
    events.push({ offset: mark.end, kind: "end", id: mark.id });
  }
  // Order by offset; at a shared offset close ranges (end) before opening (start).
  events.sort(
    (a, b) => a.offset - b.offset || (a.kind === b.kind ? 0 : a.kind === "end" ? -1 : 1),
  );

  openParagraph();
  let pos = 0;
  let active = 0;
  for (const event of events) {
    if (event.offset > pos) {
      emitText(sourceText.slice(pos, event.offset), active > 0);
      pos = event.offset;
    }
    if (event.kind === "end") {
      para.push(
        `<w:commentRangeEnd w:id="${event.id}"/><w:r><w:commentReference w:id="${event.id}"/></w:r>`,
      );
      active -= 1;
    } else {
      para.push(`<w:commentRangeStart w:id="${event.id}"/>`);
      active += 1;
    }
  }
  if (pos < sourceText.length) emitText(sourceText.slice(pos), active > 0);
  closeParagraph();

  // Delimiters let a verifier extract exactly the contract region (Word ignores
  // XML comments). They sit between paragraphs, never inside a run.
  return `<!--CONTRACT_START-->${out.join("")}<!--CONTRACT_END-->`;
}

function sectionProperties(): string {
  // Letter page, 1in margins, default footer reference (rId3 in document rels).
  return (
    `<w:sectPr><w:footerReference w:type="default" r:id="rId3"/>` +
    `<w:pgSz w:w="12240" w:h="15840"/>` +
    `<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>` +
    `</w:sectPr>`
  );
}

function documentXml(sourceText: string, marks: Mark[], analysisId: string, issuer: string): string {
  return (
    `${XML_DECL}<w:document xmlns:w="${NS_W}" xmlns:r="${NS_R}"><w:body>` +
    masthead(analysisId, issuer) +
    contractBody(sourceText, marks) +
    sectionProperties() +
    `</w:body></w:document>`
  );
}

// ── word/comments.xml ────────────────────────────────────────────────────────
function commentParagraph(label: string, value: string): string {
  return (
    `<w:p><w:pPr><w:spacing w:after="40" w:line="240" w:lineRule="auto"/></w:pPr>` +
    `<w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${escapeXmlText(label)}: </w:t></w:r>` +
    `<w:r><w:t xml:space="preserve">${escapeXmlText(value)}</w:t></w:r></w:p>`
  );
}

function commentsXml(marks: Mark[], isoDate: string, issuer: string): string {
  const date = escapeXmlAttr(isoDate);
  const author = escapeXmlAttr(issuer);
  const initials = escapeXmlAttr(issuerInitials(issuer));
  const comments = marks
    .map((mark) => {
      const body =
        mark.fields.length > 0
          ? mark.fields.map(([label, value]) => commentParagraph(label, value)).join("")
          : `<w:p/>`;
      return (
        `<w:comment w:id="${mark.id}" w:author="${author}" w:date="${date}" w:initials="${initials}">` +
        body +
        `</w:comment>`
      );
    })
    .join("");
  return `${XML_DECL}<w:comments xmlns:w="${NS_W}">${comments}</w:comments>`;
}

// ── word/styles.xml ──────────────────────────────────────────────────────────
function stylesXml(): string {
  // Helvetica throughout, 11pt, double line spacing as the document default.
  return (
    `${XML_DECL}<w:styles xmlns:w="${NS_W}"><w:docDefaults>` +
    `<w:rPrDefault><w:rPr><w:rFonts w:ascii="Helvetica" w:hAnsi="Helvetica" w:cs="Helvetica"/>` +
    `<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:rPrDefault>` +
    `<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="480" w:lineRule="auto"/></w:pPr></w:pPrDefault>` +
    `</w:docDefaults>` +
    // The font and double spacing are also carried on the Normal style so every
    // consumer resolves Helvetica and the double line spacing, not only ones
    // that honor docDefaults.
    `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/>` +
    `<w:pPr><w:spacing w:after="0" w:line="480" w:lineRule="auto"/></w:pPr>` +
    `<w:rPr><w:rFonts w:ascii="Helvetica" w:hAnsi="Helvetica" w:cs="Helvetica"/>` +
    `<w:sz w:val="22"/><w:szCs w:val="22"/></w:rPr></w:style>` +
    `</w:styles>`
  );
}

// ── word/footer1.xml (the four SHA-256 hashes) ───────────────────────────────
function footerXml(data: CraneReportData): string {
  const v = data.verification;
  const line =
    `SHA-256 · input ${v.inputHash} · registry ${v.registryHash} · ` +
    `occurrences ${v.occurrencesHash} · result ${v.resultHash}`;
  return (
    `${XML_DECL}<w:ftr xmlns:w="${NS_W}" xmlns:r="${NS_R}">` +
    `<w:p><w:pPr><w:spacing w:line="240" w:lineRule="auto"/></w:pPr>` +
    `<w:r><w:rPr><w:color w:val="${MUTED}"/><w:sz w:val="12"/><w:szCs w:val="12"/></w:rPr>` +
    `<w:t xml:space="preserve">${escapeXmlText(line)}</w:t></w:r></w:p></w:ftr>`
  );
}

// ── Doc props ────────────────────────────────────────────────────────────────
function corePropsXml(data: CraneReportData, issuer: string): string {
  const date = escapeXmlText(data.metadata.generatedAt);
  const creator = escapeXmlText(issuer);
  return (
    `${XML_DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"` +
    ` xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/"` +
    ` xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">` +
    `<dc:title>Annotated Redline</dc:title><dc:creator>${creator}</dc:creator>` +
    `<cp:lastModifiedBy>${creator}</cp:lastModifiedBy>` +
    `<dcterms:created xsi:type="dcterms:W3CDTF">${date}</dcterms:created>` +
    `<dcterms:modified xsi:type="dcterms:W3CDTF">${date}</dcterms:modified>` +
    `</cp:coreProperties>`
  );
}

/**
 * Custom document properties carry the Analysis ID and the four SHA-256 hashes
 * so they travel with the file. The fmtid GUID is the fixed OOXML custom-props
 * class id; pids are sequential starting at 2.
 */
function customPropsXml(data: CraneReportData, issuer: string): string {
  const v = data.verification;
  const entries: Array<[string, string]> = [
    [`${issuer} Analysis ID`, data.metadata.analysisId],
    [`${issuer} Input Hash (SHA-256)`, v.inputHash],
    [`${issuer} Registry Hash (SHA-256)`, v.registryHash],
    [`${issuer} Occurrences Hash (SHA-256)`, v.occurrencesHash],
    [`${issuer} Result Hash (SHA-256)`, v.resultHash],
  ];
  const props = entries
    .map(
      ([name, value], index) =>
        `<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="${index + 2}" name="${escapeXmlAttr(name)}">` +
        `<vt:lpwstr>${escapeXmlText(value)}</vt:lpwstr></property>`,
    )
    .join("");
  return (
    `${XML_DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties"` +
    ` xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">${props}</Properties>`
  );
}

// ── Public entry point ───────────────────────────────────────────────────────
/**
 * Build the Annotated Redline .docx bytes from the normalized report model and
 * the exact analyzed source text. Pure and deterministic: no analysis, no LLM,
 * no persistence. Marks and comments are anchored to the engine's own term
 * offsets; occurrences failing the slice invariant are skipped and reported.
 */
export function buildCraneAnnotatedRedlineDocx(
  data: CraneReportData,
  sourceText: string,
  issuer: string,
): CraneAnnotatedRedlineDocx {
  const { marks, skipped } = collectMarks(data, sourceText);
  const encoder = new TextEncoder();
  const part = (name: string, xml: string): ZipEntry => ({
    name,
    data: encoder.encode(xml),
  });

  const entries: ZipEntry[] = [
    part("[Content_Types].xml", contentTypesXml()),
    part("_rels/.rels", packageRelsXml()),
    part("docProps/core.xml", corePropsXml(data, issuer)),
    part("docProps/custom.xml", customPropsXml(data, issuer)),
    part("word/document.xml", documentXml(sourceText, marks, data.metadata.analysisId, issuer)),
    part("word/_rels/document.xml.rels", documentRelsXml()),
    part("word/styles.xml", stylesXml()),
    part("word/comments.xml", commentsXml(marks, data.metadata.generatedAt, issuer)),
    part("word/footer1.xml", footerXml(data)),
  ];

  return { bytes: packStoreZip(entries), markedCount: marks.length, skipped };
}
