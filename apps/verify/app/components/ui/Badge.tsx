"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import styles from "@/app/styles/ui.module.css";

type Tone = "default" | "critical" | "high" | "medium" | "low" | "pass" | "accent";

type Props = {
  children: React.ReactNode;
  tone?: Tone;
};

export default function Badge({ children, tone = "default" }: Props) {
  const { colors } = useTheme();
  const palette = tone === "critical" ? colors.critical
    : tone === "high" ? colors.high
    : tone === "medium" ? colors.medium
    : tone === "low" ? colors.low
    : tone === "pass" ? colors.pass
    : tone === "accent" ? { bg: colors.badgeBg, text: colors.accentText, border: colors.badgeBorder }
    : { bg: colors.accentBlueSoft, text: colors.textMuted, border: colors.borderLight };

  return (
    <span className={styles.badge} style={{ background: palette.bg, color: palette.text, borderColor: palette.border }}>
      {children}
    </span>
  );
}
