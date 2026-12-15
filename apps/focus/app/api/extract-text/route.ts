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
 * No engine contact. No scoring. No persistence. Stateless extraction only.
 */

import { getSessionUserId } from "@/lib/auth/session";
import { NextRequest, NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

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

function getExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot === -1) return "";
  return filename.slice(dot + 1).toLowerCase();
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
    return fail(400, "File is empty.");
  }

  if (file.size > MAX_FILE_BYTES) {
    return fail(400, "File too large. Maximum size is 10MB.");
  }

  const filename = file.name || "upload";
  const ext = getExtension(filename);

  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    return fail(500, "Failed to read uploaded file.");
  }
  const buffer = Buffer.from(arrayBuffer);

  try {
    if (ext === "pdf") {
      let pdf;
      try {
        pdf = await getDocumentProxy(new Uint8Array(buffer));
      } catch {
        return fail(
          422,
          "Failed to parse PDF. The file may be corrupted or password-protected.",
        );
      }

      let pdfText = "";
      let pages: number | undefined;
      try {
        const result = await extractText(pdf, { mergePages: true });
        const rawText: unknown = result.text;
        pdfText =
          typeof rawText === "string"
            ? rawText
            : Array.isArray(rawText)
              ? rawText.join("\n")
              : "";
        pages = result.totalPages;
      } catch {
        return fail(
          422,
          "Failed to parse PDF. The file may be corrupted or password-protected.",
        );
      }

      const trimmed = pdfText.trim();
      if (trimmed.length === 0) {
        return fail(
          422,
          "Could not extract text from this PDF. It may be a scanned image. Only text-based PDFs are supported.",
        );
      }

      return NextResponse.json<ExtractSuccess>({
        text: trimmed,
        filename,
        chars: trimmed.length,
        pages,
      });
    }

    if (ext === "docx") {
      let docxText = "";
      try {
        const result = await mammoth.extractRawText({ buffer });
        docxText = result.value || "";
      } catch {
        return fail(
          422,
          "Failed to parse document. The file may be corrupted.",
        );
      }

      const trimmed = docxText.trim();
      if (trimmed.length === 0) {
        return fail(
          422,
          "Could not extract text from this document. It may be empty or contain only images.",
        );
      }

      return NextResponse.json<ExtractSuccess>({
        text: trimmed,
        filename,
        chars: trimmed.length,
      });
    }

    if (ext === "doc") {
      return fail(
        422,
        "Legacy .doc format is not supported. Please save as .docx and re-upload.",
      );
    }

    if (ext === "txt" || ext === "md") {
      const text = buffer.toString("utf-8").trim();
      if (text.length === 0) {
        return fail(422, "File is empty.");
      }
      return NextResponse.json<ExtractSuccess>({
        text,
        filename,
        chars: text.length,
      });
    }

    return fail(
      400,
      "Unsupported file type. Please upload a .pdf, .docx, .txt, or .md file.",
    );
  } catch {
    return fail(500, "An unexpected error occurred while processing the file.");
  }
}
