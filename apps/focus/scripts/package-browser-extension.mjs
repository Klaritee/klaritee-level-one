import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

import {
  DEFAULT_EXTENSION_ORIGIN,
  EXTENSION_FILES,
  buildExtensionZip,
} from "../lib/extension/extensionZip.mjs";

// Builds dist/klaritee-extension.zip for a chosen server:
//   npm run package:extension -- --origin https://contracts.example.com
// Without --origin it targets the local server, http://localhost:3002.
// The running app also serves the same ZIP, built for its own address, at /downloads/klaritee-extension.zip.

const root = resolve(process.cwd());
const outputFile = join(root, "dist", "klaritee-extension.zip");

const originFlag = process.argv.indexOf("--origin");
const origin = originFlag === -1 ? DEFAULT_EXTENSION_ORIGIN : process.argv[originFlag + 1];
if (!origin) {
  process.stderr.write("--origin needs a value, such as https://contracts.example.com\n");
  process.exit(1);
}

const archive = await buildExtensionZip({ extensionDir: join(root, "browser-extension"), origin });

await mkdir(dirname(outputFile), { recursive: true });
await writeFile(outputFile, archive);

process.stdout.write(
  [
    `Built ${relative(root, outputFile)}`,
    `Server: ${new URL(origin).origin}`,
    `Files: ${EXTENSION_FILES.length}`,
    `Bytes: ${archive.length}`,
    `SHA-256: ${createHash("sha256").update(archive).digest("hex")}`,
  ].join("\n") + "\n",
);
