"use client";

import React from "react";
import { contractColors } from "@/lib/ui/theme";

export default function PowerBalanceMeter({
  vendorLeverage,
  customerLeverage,
}: {
  vendorLeverage: number;
  customerLeverage: number;
}) {
  const isBalanced = Math.abs(vendorLeverage - customerLeverage) <= 10;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        fontFamily: 'var(--contracts-sans, "DM Sans", sans-serif)',
      }}
    >
      {/* Customer label */}
      <span
        style={{
          fontSize: 12,
          color: contractColors.textSecondary,
          whiteSpace: "nowrap",
        }}
      >
        Customer
      </span>

      {/* Bar + needle wrapper */}
      <div style={{ position: "relative", width: 160, flexShrink: 0, height: 10 }}>
        {/* Track */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 999,
            overflow: "hidden",
            background: contractColors.surface2,
            border: `1px solid ${contractColors.border}`,
          }}
        >
          {/* Fill */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              width: `${customerLeverage}%`,
              background: contractColors.verdictGreen,
            }}
          />
        </div>

        {/* Needle — outside overflow:hidden so it protrudes above/below the track */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: `${customerLeverage}%`,
            transform: "translate(-50%, -50%)",
            width: 2,
            height: 18,
            background: contractColors.textPrimary,
            borderRadius: 1,
          }}
        />
      </div>

      {/* Vendor label */}
      <span
        style={{
          fontSize: 12,
          color: contractColors.textSecondary,
          whiteSpace: "nowrap",
        }}
      >
        Vendor
      </span>

      {/* Balanced pill */}
      {isBalanced && (
        <span
          style={{
            fontSize: 11,
            fontWeight: 600,
            color: contractColors.verdictGreen,
            background: `${contractColors.verdictGreen}1a`,
            border: `1px solid ${contractColors.verdictGreen}55`,
            padding: "3px 10px",
            borderRadius: 999,
            whiteSpace: "nowrap",
          }}
        >
          Balanced
        </span>
      )}
    </div>
  );
}