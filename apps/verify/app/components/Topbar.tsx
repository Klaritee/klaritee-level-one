"use client";

import React from "react";
import styles from "@/app/styles/shell.module.css";

type TopbarAction = {
  label: string;
  icon?: React.ReactNode;
  primary?: boolean;
  onClick?: () => void;
};

export default function Topbar({
  title,
  subtitle,
  actions = [],
}: {
  title?: string;
  subtitle?: string;
  actions?: TopbarAction[];
  forceLight?: boolean;
}) {
  return (
    <div className={styles.topbar}>
      <div className={styles.topbarInner}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {title && (
            <span style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
              {title}
            </span>
          )}
          {subtitle && (
            <span style={{
              fontSize: 11,
              color: "var(--text-muted)",
              background: "var(--surface2)",
              padding: "3px 10px",
              borderRadius: 3,
            }}>
              {subtitle}
            </span>
          )}
        </div>

        {actions.length > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {actions.map((action, i) => (
              <button
                key={i}
                type="button"
                onClick={action.onClick}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  padding: "7px 13px",
                  border: action.primary ? "1px solid var(--text-primary)" : "1px solid var(--border)",
                  background: action.primary ? "var(--text-primary)" : "var(--surface)",
                  color: action.primary ? "white" : "var(--text-secondary)",
                  borderRadius: 5,
                  fontFamily: "var(--font-dm-sans)",
                  fontSize: 12,
                  cursor: "pointer",
                  transition: "all 0.14s",
                }}
              >
                {action.icon && action.icon}
                {action.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
