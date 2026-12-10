"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import styles from "@/app/styles/ui.module.css";

type Props = {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
};

export default function SectionHeader({ eyebrow, title, description, actions }: Props) {
  const { colors } = useTheme();

  return (
    <div
      className={styles.sectionHeader}
      style={{
        ["--text-dim" as string]: colors.textDim,
        ["--text-muted" as string]: colors.textMuted,
      }}
    >
      <div>
        {eyebrow ? <div className={styles.sectionEyebrow}>{eyebrow}</div> : null}
        <h2 className={styles.sectionTitle}>{title}</h2>
        {description ? <p className={styles.sectionDescription}>{description}</p> : null}
      </div>
      {actions}
    </div>
  );
}
