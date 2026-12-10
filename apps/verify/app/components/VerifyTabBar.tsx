"use client";

import React from "react";

const T = {
  surface:    '#ffffff',
  surface2:   '#f0ede6',
  border:     '#e4dfd5',
  text:       '#1a1814',
  textSecond: '#6b6560',
  textMuted:  '#a09890',
} as const;

export type VerifyTabKey =
  | "document"
  | "overview"
  | "findings"
  | "repair"
  | "evidence"
  | "actions"
  | "review";

interface VerifyTabBarProps {
  activeTab: VerifyTabKey;
  setActiveTab: (t: VerifyTabKey) => void;
  hasResult: boolean;
  findingsCount: number;
  evidenceCount: number;
  actionsRemaining: number;
}

export default function VerifyTabBar({
  activeTab,
  setActiveTab,
  hasResult,
  findingsCount,
  evidenceCount,
  actionsRemaining,
}: VerifyTabBarProps) {
  const tabs: {
    key: VerifyTabKey;
    label: string;
    count?: number;
    requiresResult: boolean;
  }[] = [
    { key: 'document',  label: 'Document',  requiresResult: false },
    { key: 'overview',  label: 'Overview',  requiresResult: true },
    { key: 'findings',  label: 'Findings',  count: findingsCount,    requiresResult: true },
    { key: 'repair',    label: 'Repair',                             requiresResult: true },
    { key: 'evidence',  label: 'Evidence',  count: evidenceCount,    requiresResult: true },
    { key: 'actions',   label: 'Checklist', count: actionsRemaining > 0 ? actionsRemaining : undefined, requiresResult: true },
    { key: 'review',    label: 'Review',                             requiresResult: true },
  ];

  return (
    <div style={{
      display: 'flex', gap: 4,
      borderBottom: `1px solid ${T.border}`,
      marginBottom: 28,
    }}>
      {tabs.map(tab => {
        if (tab.requiresResult && !hasResult) return null;
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '10px 18px', fontSize: 14, fontWeight: 500,
              color: isActive ? T.text : T.textMuted,
              cursor: 'pointer', border: 'none', background: 'none',
              borderBottom: `2px solid ${isActive ? T.text : 'transparent'}`,
              marginBottom: -1, transition: 'all 0.15s',
              display: 'flex', alignItems: 'center', gap: 7,
              fontFamily: 'inherit',
            }}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span style={{
                fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 20,
                background: isActive ? T.text : T.surface2,
                color: isActive ? 'white' : T.textSecond,
              }}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}