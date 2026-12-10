"use client";

import React from "react";
import type { NegotiationItem, NegotiationPlan } from "@/app/lib/verify/lenses/contract/negotiation/generateNegotiationPlan";

function SectionLabel({ text }: { text: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
      <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.6px", color: "#9c9484" }}>{text}</div>
      <div style={{ height: 1, flex: 1, background: "#e2ddd4" }} />
    </div>
  );
}

function Bucket({ title, items, leverage }: { title: string; items: NegotiationItem[]; leverage: string }) {
  if (!items.length) return null;
  return (
    <div style={{ marginTop: 16 }}>
      <SectionLabel text={title} />
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((item, index) => (
          <div key={`${item.reasonCode}-${index}`} style={{ background: "#ffffff", border: "1px solid #e2ddd4", borderRadius: 8, padding: "18px 20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 8, alignItems: "flex-start" }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: "#18160f", lineHeight: 1.45 }}>{item.ask}</div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, background: "#fdf0e4", color: "#8b4a0e", border: "1px solid #e8c490", padding: "4px 12px", borderRadius: 3 }}>{leverage}</div>
            </div>
            <div style={{ color: "#5c5748", marginBottom: 10, fontSize: 13, lineHeight: 1.6 }}>{item.issue}</div>
            <div style={{ padding: "9px 14px", background: "#e6f0eb", borderRadius: 6 }}>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.7px", textTransform: "uppercase", color: "#1e4d35", marginBottom: 4 }}>Your Ask</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#18160f", lineHeight: 1.4 }}>{item.ask}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function NegotiationPanel({ plan }: { plan: NegotiationPlan }) {
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 10, alignItems: "center" }}>
        <div>
          <div style={{ fontWeight: 600, marginBottom: 4, color: "#18160f", fontSize: 15 }}>Negotiation strategy</div>
          <div style={{ color: "#9c9484", fontSize: 12 }}>Recommended asks grouped by urgency.</div>
        </div>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, background: "#fdf0e4", color: "#8b4a0e", border: "1px solid #e8c490", padding: "4px 12px", borderRadius: 3 }}>Leverage {plan.overallLeverage}</div>
      </div>
      <Bucket title="PRIORITY · ADDRESS BEFORE SIGNING" items={plan.priority} leverage={plan.overallLeverage} />
      <Bucket title="RECOMMENDED · NEGOTIATE IF POSSIBLE" items={plan.recommended} leverage={plan.overallLeverage} />
      <Bucket title="OPTIONAL · LOWER PRIORITY" items={plan.optional} leverage={plan.overallLeverage} />
    </div>
  );
}
