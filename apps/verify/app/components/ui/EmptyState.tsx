"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import styles from "@/app/styles/ui.module.css";

type Props = {
  title: string;
  description: string;
};

export default function EmptyState({ title, description }: Props) {
  const { colors } = useTheme();

  return (
    <div className={styles.emptyState} style={{ ["--card-border" as string]: colors.border, ["--text-muted" as string]: colors.textMuted }}>
      <div style={{ fontWeight: 600, color: colors.text, marginBottom: 6 }}>{title}</div>
      <div>{description}</div>
    </div>
  );
}
