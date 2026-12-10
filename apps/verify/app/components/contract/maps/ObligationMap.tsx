"use client";

import React from "react";
import type { Obligation, Party, ContractFinding } from "@/app/lib/verify/lenses/contract/types";

type Props = {
  obligations: Obligation[];
  parties: Party[];
  findings?: ContractFinding[];
};

function isWarning(obl: Obligation, findings: ContractFinding[]): boolean {
  return findings.some((f) =>
    f.occurrences.some(
      (o) => o.start >= obl.sourceSpan.start && o.end <= obl.sourceSpan.end
    )
  );
}

export default function ObligationMap({ obligations, parties, findings = [] }: Props) {
  const partyNames = parties
    .filter((p) => p.role === "party_a" || p.role === "party_b")
    .map((p) => p.name.toLowerCase());

  const partyA = partyNames[0] || "party a";
  const partyB = partyNames[1] || "party b";

  const groupA = obligations.filter((o) => o.obligor.toLowerCase() === partyA);
  const groupB = obligations.filter((o) => o.obligor.toLowerCase() === partyB);
  const unresolved = obligations.filter(
    (o) => o.obligor.toLowerCase() !== partyA && o.obligor.toLowerCase() !== partyB
  );

  // Combine unresolved into vendor column if no party B
  const vendorItems = groupB.length > 0 ? groupB : unresolved;
  const customerLabel = partyA.charAt(0).toUpperCase() + partyA.slice(1);
  const vendorLabel = groupB.length > 0
    ? partyB.charAt(0).toUpperCase() + partyB.slice(1)
    : "Vendor";

  const renderColumn = (
    items: Obligation[],
    label: string,
    isCustomer: boolean
  ) => (
    <div style={{ flex: 1 }}>
      <div style={{ marginBottom: 12 }}>
        <span style={{
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.7px",
          textTransform: "uppercase" as const,
          padding: "4px 10px",
          borderRadius: 3,
          background: isCustomer ? "#e6f0eb" : "#fdf0e4",
          color: isCustomer ? "#1e4d35" : "#8b4a0e",
          fontFamily: '"DM Sans", sans-serif',
        }}>
          {label}
        </span>
      </div>

      {items.length === 0 && (
        <div style={{ fontSize: 12, color: "#9c9484", fontStyle: "italic" }}>
          No obligations extracted
        </div>
      )}

      {items.map((obl) => {
        const warn = isWarning(obl, findings);
        return (
          <div key={obl.id} style={{
            display: "flex",
            alignItems: "flex-start",
            gap: 8,
            marginBottom: 9,
          }}>
            <div style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              flexShrink: 0,
              marginTop: 5,
              background: warn ? "#8b4a0e" : "#9c9484",
            }} />
            <div style={{
              fontSize: 12,
              color: warn ? "#8b4a0e" : "#5c5748",
              lineHeight: 1.5,
              fontFamily: '"DM Sans", sans-serif',
              display: "flex",
              alignItems: "flex-start",
              gap: 4,
            }}>
              {obl.action}{obl.object ? ` ${obl.object}` : ""}
              {warn && (
                <span style={{
                  display: "inline-block",
                  width: 8,
                  height: 8,
                  flexShrink: 0,
                  marginTop: 3,
                  background: "#8b4a0e",
                  clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
                }} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1px 1fr", gap: 16 }}>
      {renderColumn(groupA.length > 0 ? groupA : [], customerLabel, true)}
      <div style={{ background: "#e2ddd4", width: 1 }} />
      {renderColumn(vendorItems, vendorLabel, false)}
    </div>
  );
}