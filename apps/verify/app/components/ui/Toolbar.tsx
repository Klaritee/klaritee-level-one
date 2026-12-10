import React from "react";
import styles from "@/app/styles/ui.module.css";

export default function Toolbar({ children }: { children: React.ReactNode }) {
  return <div className={styles.toolbar}>{children}</div>;
}

export function ToolbarSpacer() {
  return <div className={styles.toolbarSpacer} />;
}
