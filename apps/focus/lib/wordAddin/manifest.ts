import { createHash } from "node:crypto";

/**
 * Fills in word-addin/manifest.template.xml for one Klaritee Focus server.
 *
 * __FOCUS_ORIGIN__ becomes the server's origin, XML-escaped. __ADDIN_ID__ becomes a GUID derived
 * from that origin: the first 16 bytes of SHA-256 over "klaritee-focus-word-addin:" + origin, with
 * the RFC 9562 version 8 (custom) and variant bits set. The same server always gets the same ID, and
 * different servers get different IDs, so Word treats each installation as its own add-in.
 */

export function wordAddinId(origin: string): string {
  const bytes = createHash("sha256").update(`klaritee-focus-word-addin:${origin}`, "utf8").digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x80;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function escapeXmlAttribute(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function renderWordAddinManifest(template: string, requestOrigin: string): string {
  const url = new URL(requestOrigin);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("The add-in origin must use http or https.");
  }
  const origin = url.origin;
  if (!template.includes("__FOCUS_ORIGIN__") || template.split("__ADDIN_ID__").length !== 2) {
    throw new Error("word-addin/manifest.template.xml is missing its placeholders.");
  }
  return template
    .replaceAll("__FOCUS_ORIGIN__", escapeXmlAttribute(origin))
    .replace("__ADDIN_ID__", wordAddinId(origin));
}
