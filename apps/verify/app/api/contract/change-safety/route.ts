// app/api/contract/change-safety/route.ts
// POST — runs change safety analysis without full detector suite.

import { NextRequest, NextResponse } from "next/server";
import { buildContractModel } from "@/app/lib/verify/lenses/contract/model/buildContractModel";
import { analyzeChangeSafety } from "@/app/lib/verify/lenses/contract/changeSafety/analyzeChangeSafety";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { documentText, changedSectionIndex } = body as {
      documentText: string;
      changedSectionIndex: number;
    };

    if (!documentText || typeof documentText !== "string") {
      return NextResponse.json(
        { error: "documentText is required" },
        { status: 400 }
      );
    }

    if (typeof changedSectionIndex !== "number" || changedSectionIndex < 0) {
      return NextResponse.json(
        { error: "changedSectionIndex must be a non-negative number" },
        { status: 400 }
      );
    }

    const model = buildContractModel(documentText);
    const report = analyzeChangeSafety(model, changedSectionIndex);

    return NextResponse.json({ report });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
