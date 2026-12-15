import { readFile } from "node:fs/promises";
import { join } from "node:path";

/**
 * Builds the Chrome extension ZIP for one Klaritee Focus server.
 *
 * The extension in browser-extension/ points at http://localhost:3002. The ZIP is built with the
 * server's own origin written into the two places that name it: the API address in sidepanel.js
 * and host_permissions in manifest.json. Every file carries the same fixed timestamp, so the same
 * origin always produces a byte-identical ZIP.
 *
 * Used by app/downloads/klaritee-extension.zip/route.ts and scripts/package-browser-extension.mjs.
 */

export const EXTENSION_FILES = [
  "manifest.json",
  "background.js",
  "content.js",
  "sidepanel.html",
  "sidepanel.js",
  "icons/icon16.png",
  "icons/icon32.png",
  "icons/icon48.png",
  "icons/icon128.png",
];

export const DEFAULT_EXTENSION_ORIGIN = "http://localhost:3002";

const API_URL_LINE = `  const API_URL = "${DEFAULT_EXTENSION_ORIGIN}/api/analyze/contract";`;

// 1980-01-01 00:00:00, the earliest date a ZIP entry can hold.
const DOS_TIME = 0;
const DOS_DATE = (1 << 5) | 1;

/** An http or https origin such as https://contracts.example.com, with no path. */
export function normaliseOrigin(value) {
  const url = new URL(value);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("The extension origin must use http or https.");
  }
  return url.origin;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function localHeader(nameBuffer, data, crc) {
  const header = Buffer.alloc(30);
  header.writeUInt32LE(0x04034b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(0x0800, 6);
  header.writeUInt16LE(0, 8);
  header.writeUInt16LE(DOS_TIME, 10);
  header.writeUInt16LE(DOS_DATE, 12);
  header.writeUInt32LE(crc, 14);
  header.writeUInt32LE(data.length, 18);
  header.writeUInt32LE(data.length, 22);
  header.writeUInt16LE(nameBuffer.length, 26);
  header.writeUInt16LE(0, 28);
  return header;
}

function centralHeader(nameBuffer, data, crc, localOffset) {
  const header = Buffer.alloc(46);
  header.writeUInt32LE(0x02014b50, 0);
  header.writeUInt16LE(20, 4);
  header.writeUInt16LE(20, 6);
  header.writeUInt16LE(0x0800, 8);
  header.writeUInt16LE(0, 10);
  header.writeUInt16LE(DOS_TIME, 12);
  header.writeUInt16LE(DOS_DATE, 14);
  header.writeUInt32LE(crc, 16);
  header.writeUInt32LE(data.length, 20);
  header.writeUInt32LE(data.length, 24);
  header.writeUInt16LE(nameBuffer.length, 28);
  header.writeUInt16LE(0, 30);
  header.writeUInt16LE(0, 32);
  header.writeUInt16LE(0, 34);
  header.writeUInt16LE(0, 36);
  header.writeUInt32LE(0, 38);
  header.writeUInt32LE(localOffset, 42);
  return header;
}

function endRecord(entryCount, centralSize, centralOffset) {
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entryCount, 8);
  end.writeUInt16LE(entryCount, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(centralOffset, 16);
  end.writeUInt16LE(0, 20);
  return end;
}

/** The file's bytes with the server origin written in. Only manifest.json and sidepanel.js change. */
function withOrigin(file, data, origin) {
  if (file === "manifest.json") {
    const manifest = JSON.parse(data.toString("utf8"));
    manifest.host_permissions = [`${origin}/*`];
    return Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  }
  if (file === "sidepanel.js") {
    const source = data.toString("utf8");
    const lines = source.split("\n");
    const matches = lines.filter((line) => line === API_URL_LINE).length;
    if (matches !== 1) {
      throw new Error("browser-extension/sidepanel.js must contain the API_URL line exactly once.");
    }
    const replaced = lines
      .map((line) =>
        line === API_URL_LINE
          ? `  const API_URL = ${JSON.stringify(`${origin}/api/analyze/contract`)};`
          : line,
      )
      .join("\n");
    return Buffer.from(replaced, "utf8");
  }
  return data;
}

/**
 * @param {{ extensionDir: string, origin: string }} options
 * @returns {Promise<Buffer>}
 */
export async function buildExtensionZip({ extensionDir, origin }) {
  const serverOrigin = normaliseOrigin(origin);
  const localParts = [];
  const centralParts = [];
  let localOffset = 0;

  for (const file of EXTENSION_FILES) {
    const data = withOrigin(file, await readFile(join(extensionDir, file)), serverOrigin);
    const nameBuffer = Buffer.from(file, "utf8");
    const crc = crc32(data);

    const local = localHeader(nameBuffer, data, crc);
    localParts.push(local, nameBuffer, data);
    centralParts.push(centralHeader(nameBuffer, data, crc, localOffset), nameBuffer);
    localOffset += local.length + nameBuffer.length + data.length;
  }

  const centralDirectory = Buffer.concat(centralParts);
  return Buffer.concat([
    ...localParts,
    centralDirectory,
    endRecord(EXTENSION_FILES.length, centralDirectory.length, localOffset),
  ]);
}
