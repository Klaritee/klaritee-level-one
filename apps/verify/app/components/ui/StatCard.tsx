"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import SurfaceCard from "./SurfaceCard";
import styles from "@/app/styles/ui.module.css";

type Props = {
  label: string;
  value: React.ReactNode;
  hint?: string;
};

export default function StatCard({ label, value, hint }: Props) {
  const { colors } = useTheme();

  return (
    <SurfaceCard padding="dense">
      <div style={{ fontSize: 12, color: colors.textDim, marginBottom: 8 }}>{label}</div>
      <div className={styles.statCardValue} style={{ color: colors.text }}>{value}</div>
      {hint ? <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 8 }}>{hint}</div> : null}
    </SurfaceCard>
  );
}
