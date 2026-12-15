import { join } from "node:path";

import { buildExtensionZip } from "@/lib/extension/extensionZip.mjs";

/**
 * GET /downloads/klaritee-extension.zip
 *
 * The Chrome extension, built on request so it talks to the server it was downloaded from.
 * See lib/extension/extensionZip.mjs.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const archive = await buildExtensionZip({
    extensionDir: join(process.cwd(), "browser-extension"),
    origin,
  });
  return new Response(new Uint8Array(archive), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": 'attachment; filename="klaritee-extension.zip"',
      "Cache-Control": "no-store",
    },
  });
}
