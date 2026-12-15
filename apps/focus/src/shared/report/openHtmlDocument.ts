/**
 * Browser-only delivery for generated reports.
 *
 * openHtmlDocument opens an HTML report in a new tab from a Blob URL, so the
 * browser's own Save and Print work on a real, addressable document. It returns
 * false when a pop-up blocker stops the tab. downloadBytes saves a binary
 * report, such as a .docx, under its filename.
 */

/** The media type of a Word document, for downloadBytes. */
export const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function openHtmlDocument(html: string): boolean {
  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  const win = window.open(url, "_blank");
  if (win === null) {
    URL.revokeObjectURL(url);
    return false;
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export function downloadBytes(bytes: Uint8Array, filename: string, mime: string): void {
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const url = URL.createObjectURL(new Blob([buffer], { type: mime }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
