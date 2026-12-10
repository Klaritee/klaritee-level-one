// app/api/extract-text/route.ts
// Extracts plain text from uploaded .pdf and .docx files
// REQUIRES: npm install unpdf mammoth

import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const filename = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());

    // ── PDF Extraction ──
    if (filename.endsWith(".pdf")) {
      try {
        const pdf = await getDocumentProxy(new Uint8Array(buffer));
        const { text } = await extractText(pdf, { mergePages: true });
        const trimmed = (text as string)?.trim();

        if (!trimmed || trimmed.length === 0) {
          return NextResponse.json(
            { error: "Could not extract text from this PDF. It may be a scanned image — only text-based PDFs are supported." },
            { status: 422 }
          );
        }

        return NextResponse.json({
          text: trimmed,
          filename: file.name,
          pages: pdf.numPages,
          chars: trimmed.length,
        });
      } catch (pdfError: any) {
        console.error("PDF parse error:", pdfError);
        return NextResponse.json(
          { error: "Failed to parse PDF. The file may be corrupted or password-protected." },
          { status: 422 }
        );
      }
    }

    // ── DOCX Extraction ──
    if (filename.endsWith(".docx") || filename.endsWith(".doc")) {
      try {
        const result = await mammoth.extractRawText({ buffer });
        const text = result.value?.trim();

        if (!text || text.length === 0) {
          return NextResponse.json(
            { error: "Could not extract text from this document. It may be empty or contain only images." },
            { status: 422 }
          );
        }

        return NextResponse.json({
          text,
          filename: file.name,
          chars: text.length,
        });
      } catch (docError: any) {
        console.error("DOCX parse error:", docError);
        if (filename.endsWith(".doc")) {
          return NextResponse.json(
            { error: "Legacy .doc format is not supported. Please save as .docx and re-upload." },
            { status: 422 }
          );
        }
        return NextResponse.json(
          { error: "Failed to parse document. The file may be corrupted." },
          { status: 422 }
        );
      }
    }

    // ── Plain text fallback ──
    if (filename.endsWith(".txt") || filename.endsWith(".md")) {
      const text = buffer.toString("utf-8").trim();
      if (!text || text.length === 0) {
        return NextResponse.json({ error: "File is empty." }, { status: 422 });
      }
      return NextResponse.json({
        text,
        filename: file.name,
        chars: text.length,
      });
    }

    return NextResponse.json(
      { error: "Unsupported file type. Please upload a .pdf, .docx, or .txt file." },
      { status: 400 }
    );
  } catch (err: any) {
    console.error("Extract-text error:", err);
    return NextResponse.json(
      { error: "An unexpected error occurred while processing the file." },
      { status: 500 }
    );
  }
}