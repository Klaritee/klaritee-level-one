"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import styles from "@/app/styles/ui.module.css";

type Props = {
  children: React.ReactNode;
  className?: string;
  padding?: "dense" | "normal" | "spacious";
  style?: React.CSSProperties;
};

export default function SurfaceCard({ children, className, padding = "normal", style }: Props) {
  const { colors } = useTheme();
  const paddingClass = padding === "dense" ? styles.surfaceCardDense : padding === "spacious" ? styles.surfaceCardSpacious : styles.surfaceCardNormal;

  return (
    <div
      className={[styles.surfaceCard, paddingClass, className].filter(Boolean).join(" ")}
      style={{
        ...style,
        ["--card-bg" as string]: colors.cardBg,
        ["--card-border" as string]: colors.border,
        ["--card-shadow" as string]: colors.cardShadow,
      }}
    >
      {children}
    </div>
  );
}
