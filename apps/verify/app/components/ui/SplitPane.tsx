import React from "react";
import styles from "@/app/styles/ui.module.css";

export default function SplitPane({ primary, secondary }: { primary: React.ReactNode; secondary: React.ReactNode }) {
  return (
    <div className={styles.splitPane}>
      <div>{primary}</div>
      <div>{secondary}</div>
    </div>
  );
}
