"use client";

import React from "react";
import { useRouter } from "next/navigation";
import styles from "@/app/styles/shell.module.css";

type NavItem = {
  id: string;
  label: string;
  description: string;
  href?: string;
  icon: React.ReactNode;
};

type MatterItem = {
  id: string;
  name: string;
  meta: string;
  risk: "high" | "mod" | "clear";
  riskLabel: string;
};

const NAV_ITEMS: NavItem[] = [
  {
    id: "contracts",
    label: "All Contracts",
    description: "",
    href: "/verify/lens/contract",
    icon: (
      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
    ),
  },
  {
    id: "recent",
    label: "Recent",
    description: "",
    href: "/",
    icon: (
      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    id: "tracker",
    label: "Matter Tracker",
    description: "",
    href: "/",
    icon: (
      <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path d="M3 6h18M3 12h18M3 18h18" />
      </svg>
    ),
  },
];

const RECENT_MATTERS: MatterItem[] = [
  { id: "1", name: "MSA — Infinite Software v3", meta: "Today · SaaS Agreement", risk: "high", riskLabel: "3 Issues Need Review" },
  { id: "2", name: "NDA — Meridian Ventures", meta: "Yesterday · Non-Disclosure", risk: "mod", riskLabel: "1 Item to Negotiate" },
  { id: "3", name: "Employment Agreement — J. Kim", meta: "Mar 15 · Employment", risk: "clear", riskLabel: "Clear" },
];

export default function Sidebar({
  current = "contracts",
}: {
  current?: string;
}) {
  const router = useRouter();

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarInner}>
        <div className={styles.logoBanner}>
          <div className={styles.logo}>
            <span style={{ color: "var(--verdict-green)" }}>Klaritee</span>
            {" "}Contracts{" "}
            <span style={{
              display: "inline-block",
              marginLeft: 4,
              fontSize: 9,
              fontWeight: 600,
              letterSpacing: "0.8px",
              textTransform: "uppercase" as const,
              color: "var(--gold)",
              background: "var(--gold-light)",
              border: "1px solid #e0d4b0",
              padding: "2px 7px",
              borderRadius: 3,
              verticalAlign: "middle",
              fontFamily: "var(--font-dm-sans)",
            }}>Beta</span>
          </div>
          <div className={styles.logoSubtle}>
            Contract intelligence. Counsel confidence.
          </div>
        </div>

        <div className={styles.navSectionLabel}>Navigation</div>
        <nav className={styles.navGroup}>
          {NAV_ITEMS.map((item) => {
            const active = item.id === current;
            return (
              <button
                key={item.id}
                type="button"
                className={[styles.navItem, active ? styles.navItemActive : ""].join(" ")}
                onClick={() => item.href && router.push(item.href)}
              >
                <span style={{ opacity: active ? 1 : 0.6, flexShrink: 0 }}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={styles.navSectionLabel} style={{ marginTop: 8 }}>Recent Matters</div>
        {RECENT_MATTERS.map((matter) => (
          <div key={matter.id} className={styles.matterItem}>
            <div className={styles.matterName}>{matter.name}</div>
            <div className={styles.matterMeta}>{matter.meta}</div>
            <div className={
              matter.risk === "high" ? styles.matterRiskHigh :
              matter.risk === "mod" ? styles.matterRiskMod :
              styles.matterRiskClear
            }>
              {matter.risk === "clear" ? "✓" : "⚠"} {matter.riskLabel}
            </div>
          </div>
        ))}

        <div className={styles.sidebarFooter}>
          <button
            type="button"
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 7,
              padding: 10,
              background: "var(--text-primary)",
              color: "white",
              border: "none",
              borderRadius: 6,
              fontFamily: "var(--font-dm-sans)",
              fontSize: 13,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            + New Contract
          </button>
        </div>
      </div>
    </aside>
  );
}
