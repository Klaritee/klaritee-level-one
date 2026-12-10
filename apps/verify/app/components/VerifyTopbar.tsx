"use client";

import React from "react";
import { DOCUMENT_TYPE_OPTIONS, type DocumentTypeValue } from "../lib/evaluationState";
import type { ExecEvaluation } from "@/lib/engine/types";

const T = {
  surface:    '#ffffff',
  surface2:   '#f0ede6',
  border:     '#e4dfd5',
  text:       '#1a1814',
  textSecond: '#6b6560',
  textMuted:  '#a09890',
} as const;

function IconPlus() {
  return (
    <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M12 4v16m8-8H4"/>
    </svg>
  );
}
function IconDownload() {
  return (
    <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
    </svg>
  );
}
function IconRefresh() {
  return (
    <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
    </svg>
  );
}
function IconColumns() {
  return (
    <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7"/>
    </svg>
  );
}

interface VerifyTopbarProps {
  documentType: DocumentTypeValue | '';
  lens: "EXEC" | "COMPLIANCE" | "CONTRACT";
  result: ExecEvaluation | null;
  uploadedFilename: string | null;
  onNewRun: () => void;
  onExport: () => void;
  onCompare: () => void;
  onReEvaluate: () => void;
}

export default function VerifyTopbar({
  documentType,
  lens,
  result,
  uploadedFilename,
  onNewRun,
  onExport,
  onCompare,
  onReEvaluate,
}: VerifyTopbarProps) {
  const docTypeLabel = DOCUMENT_TYPE_OPTIONS.find(o => o.value === documentType)?.label ?? 'General / Other';
  const lensLabel    = lens === 'EXEC' ? 'Executive' : lens === 'COMPLIANCE' ? 'Compliance' : 'Contract';

  // Title: uploaded filename (without extension) or doc type label
  const title = uploadedFilename
    ? uploadedFilename.replace(/\.[^/.]+$/, '')
    : docTypeLabel;

  const badgeLabel = `${lensLabel} · ${docTypeLabel}`;

  return (
    <div style={{
      background: T.surface, borderBottom: `1px solid ${T.border}`,
      padding: '0 36px', height: 60, display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 5,
      flexShrink: 0,
    }}>
      {/* Left: title + badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        <span style={{
          fontSize: 15, fontWeight: 600, color: T.text,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          maxWidth: 320,
        }}>
          {title}
        </span>
        <span style={{
          fontSize: 11, color: T.textMuted, background: T.surface2,
          padding: '3px 10px', borderRadius: 20, fontWeight: 500,
          whiteSpace: 'nowrap', flexShrink: 0,
        }}>
          {badgeLabel}
        </span>
      </div>

      {/* Right: action buttons */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <Btn onClick={onNewRun} icon={<IconPlus/>}>New Run</Btn>
        {result && (
          <>
            <Btn onClick={onExport} icon={<IconDownload/>}>Export</Btn>
            <Btn onClick={onCompare} icon={<IconColumns/>}>Compare</Btn>
            <Btn onClick={onReEvaluate} icon={<IconRefresh/>} primary>Re-Evaluate</Btn>
          </>
        )}
      </div>
    </div>
  );
}

function Btn({ children, onClick, icon, primary }: {
  children: React.ReactNode;
  onClick: () => void;
  icon?: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
        border: primary ? `1px solid ${T.text}` : `1px solid ${T.border}`,
        background: primary ? T.text : T.surface,
        color: primary ? 'white' : T.textSecond,
        borderRadius: 7, fontFamily: 'inherit', fontSize: 13,
        cursor: 'pointer', transition: 'opacity 0.14s', whiteSpace: 'nowrap',
      }}
      onMouseEnter={e => (e.currentTarget.style.opacity = '0.8')}
      onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
    >
      {icon}{children}
    </button>
  );
}