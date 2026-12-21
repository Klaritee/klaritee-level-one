/**
 * Klaritee Focus — File Extraction Route
 *
 * POST /api/extract-text
 *
 * Accepts multipart/form-data with a single `file` field. Returns clean
 * UTF-8 plaintext extracted from PDF, DOCX, TXT, or MD files.
 *
 * Mirrors the production pattern used in Klaritee Verify. The browser
 * never parses binaries. The textarea only ever receives strings.
 *
 * The extraction itself lives in lib/documentExtraction/extractDocumentText.ts,
 * the one implementation shared with the local MCP adapter.
 *
 * No engine contact. No scoring. No persistence. Stateless extraction only.
 */

import { getSessionUserId } from "@/lib/auth/session";
import {
  EXTRACTION_MESSAGES,
  MAX_DOCUMENT_BYTES,
  documentExtension,
  extractDocumentText,
} from "@/lib/documentExtraction/extractDocumentText";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ExtractSuccess = {
  text: string;
  filename: string;
  chars: number;
  pages?: number;
};

type ExtractError = {
  error: string;
};

function fail(status: number, message: string): NextResponse<ExtractError> {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(
  request: NextRequest,
): Promise<NextResponse<ExtractSuccess | ExtractError>> {
  if (!(await getSessionUserId())) {
    return fail(401, "Unauthorized.");
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return fail(400, "Invalid request. Expected multipart/form-data.");
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return fail(400, "No file provided");
  }

  if (file.size === 0) {
    return fail(400, EXTRACTION_MESSAGES.emptyFile);
  }

  if (file.size > MAX_DOCUMENT_BYTES) {
    return fail(400, EXTRACTION_MESSAGES.fileTooLarge);
  }

  const filename = file.name || "upload";
  const ext = documentExtension(filename);

  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    return fail(500, "Failed to read uploaded file.");
  }

  try {
    const extracted = await extractDocumentText({
      extension: ext,
      bytes: new Uint8Array(arrayBuffer),
    });
    if (!extracted.ok) {
      return fail(extracted.status, extracted.error);
    }
    if (extracted.pages !== undefined) {
      return NextResponse.json<ExtractSuccess>({
        text: extracted.text,
        filename,
        chars: extracted.chars,
        pages: extracted.pages,
      });
    }
    return NextResponse.json<ExtractSuccess>({
      text: extracted.text,
      filename,
      chars: extracted.chars,
    });
  } catch {
    return fail(500, EXTRACTION_MESSAGES.unexpected);
  }
}
