"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import type { IntentMatchResult } from "@/app/lib/verify/lenses/contract/types";
import Badge from "@/app/components/ui/Badge";

export default function IntentMatcher({ results, onAddStatement }: { results: IntentMatchResult[]; onAddStatement?: () => void }) {
  const { colors } = useTheme();
  const buckets = {
    conflict: results.filter((result) => result.status === "conflict"),
    missing: results.filter((result) => result.status === "missing"),
    match: results.filter((result) => result.status === "match"),
  };

  const renderBucket = (title: string, items: IntentMatchResult[], tone: "critical" | "high" | "pass") => items.length ? (
    <div style={{ marginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
        <div style={{ fontWeight: 600 }}>{title}</div>
        <Badge tone={tone}>{items.length}</Badge>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((item, index) => (
          <div key={index} style={{ border: `1px solid ${colors.borderLight}`, background: colors.altCardBg, borderRadius: 14, padding: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
              <div style={{ fontWeight: 600 }}>{item.statement.text}</div>
              <Badge tone={tone}>{item.status}</Badge>
            </div>
            {item.evidence ? <div style={{ color: colors.textDim, marginBottom: 8 }}>&quot;{item.evidence}&quot;</div> : null}
            <div style={{ color: colors.textMuted }}>{item.explanation}</div>
          </div>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Intent match</div>
          <div style={{ color: colors.textMuted, fontSize: 12 }}>{buckets.match.length} of {results.length} desired outcomes are confirmed.</div>
        </div>
        {onAddStatement ? <button type="button" onClick={onAddStatement} style={{ border: `1px solid ${colors.borderLight}`, background: "transparent", color: colors.text, borderRadius: 10, padding: "8px 12px", cursor: "pointer" }}>Add statement</button> : null}
      </div>
      {renderBucket("Conflicts", buckets.conflict, "critical")}
      {renderBucket("Missing", buckets.missing, "high")}
      {renderBucket("Matches", buckets.match, "pass")}
    </div>
  );
}
