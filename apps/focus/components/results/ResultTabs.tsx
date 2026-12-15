"use client";

import styles from "./ResultTabs.module.css";

export type ResultView = "brief" | "spotted" | "pretentious" | "reports";

const BASE_TABS: readonly { id: ResultView; label: string }[] = [
  { id: "brief", label: "Brief" },
  { id: "spotted", label: "Spotted" },
  { id: "pretentious", label: "Pretentious" },
];

export default function ResultTabs({
  active,
  onChange,
  showReports = false,
}: {
  active: ResultView;
  onChange: (view: ResultView) => void;
  showReports?: boolean;
}) {
  const tabs = showReports
    ? [
        { id: "brief" as const, label: "Brief" },
        { id: "spotted" as const, label: "Spotted" },
        { id: "reports" as const, label: "Reports" },
        { id: "pretentious" as const, label: "Pretentious" },
      ]
    : BASE_TABS;

  return (
    <nav className={styles.tabBar} role="tablist" aria-label="Result views">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={active === tab.id ? styles.tabActive : styles.tab}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
