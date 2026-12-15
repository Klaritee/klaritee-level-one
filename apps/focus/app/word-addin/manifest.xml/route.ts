import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { renderWordAddinManifest } from "@/lib/wordAddin/manifest";

/**
 * GET /word-addin/manifest.xml
 *
 * The Word add-in manifest, filled in for the server it was downloaded from.
 * See lib/wordAddin/manifest.ts and word-addin/manifest.template.xml.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const template = await readFile(join(process.cwd(), "word-addin", "manifest.template.xml"), "utf8");
  const manifest = renderWordAddinManifest(template, new URL(request.url).origin);
  return new Response(manifest, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Content-Disposition": 'attachment; filename="klaritee-word-addin-manifest.xml"',
      "Cache-Control": "no-store",
    },
  });
}
