"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";

export type LensId = "executive" | "compliance" | "contract";

interface LensSwitcherProps {
  currentLens: LensId;
  onChange: (lens: LensId) => void;
}

const lensOptions: Array<{ id: LensId; label: string; isBeta?: boolean }> = [
  { id: "executive", label: "Executive" },
  { id: "compliance", label: "Compliance" },
  { id: "contract", label: "Contract", isBeta: true },
];

export default function LensSwitcher({ currentLens, onChange }: LensSwitcherProps) {
  const { colors } = useTheme();

  return (
    <div
      style={{
        display: "inline-flex",
        borderRadius: 8,
        border: `1px solid ${colors.border}`,
        overflow: "hidden",
      }}
    >
      {lensOptions.map((opt, idx) => {
        const isActive = currentLens === opt.id;
        const isLast = idx === lensOptions.length - 1;
        return (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            style={{
              padding: "8px 16px",
              fontSize: 13,
              fontWeight: isActive ? 600 : 400,
              border: "none",
              cursor: "pointer",
              backgroundColor: isActive
                ? colors.cardBg
                : "transparent",
              color: isActive
                ? colors.text
                : colors.textMuted,
              transition: "all 0.15s ease",
              display: "flex",
              alignItems: "center",
              gap: 6,
              borderRight: !isLast
                ? `1px solid ${colors.borderLight}`
                : "none",
            }}
          >
            {opt.label}
            {opt.isBeta && (
              <span
                style={{
                  fontSize: 9,
                  fontWeight: 600,
                  padding: "1px 5px",
                  borderRadius: 4,
                  backgroundColor: "rgba(99, 102, 241, 0.15)",
                  color: "#818cf8",
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                }}
              >
                Beta
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
