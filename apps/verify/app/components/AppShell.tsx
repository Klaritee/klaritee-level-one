"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import styles from "@/app/styles/shell.module.css";

type Props = {
  sidebar: React.ReactNode;
  topbar?: React.ReactNode;
  children: React.ReactNode;
  forceLight?: boolean;
};

export default function AppShell({ sidebar, topbar, children, forceLight = false }: Props) {
  const { colors } = useTheme();

  return (
    <div
      className={styles.shell}
      style={{
        ["--app-bg" as string]: forceLight ? "#f5f3ee" : colors.bg,
        ["--app-text" as string]: forceLight ? "#18160f" : colors.text,
        ["--app-border" as string]: forceLight ? "#e2ddd4" : colors.border,
        ["--app-surface" as string]: forceLight ? "#ffffff" : colors.surface,
        ["--app-header-bg" as string]: forceLight ? "rgba(245,243,238,0.96)" : colors.headerBg,
        ["--app-accent-soft" as string]: forceLight ? "#e6f0eb" : colors.accentBlueSoft,
        ["--app-accent-border" as string]: forceLight ? "#1e4d35" : colors.badgeBorder,
        ["--app-muted" as string]: forceLight ? "#5c5748" : colors.textMuted,
      }}
    >
      <div className={styles.frame}>
        <aside className={styles.sidebar}>{sidebar}</aside>
        <div className={styles.content}>
          {topbar ? <div className={styles.topbar}>{topbar}</div> : null}
          <main className={styles.main}>{children}</main>
        </div>
      </div>
    </div>
  );
}
