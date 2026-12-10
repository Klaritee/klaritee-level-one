"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { DOCUMENT_TYPE_OPTIONS, type DocumentTypeValue } from "../lib/evaluationState";
import type { ExecEvaluation } from "@/lib/engine/types";

// ── Design Tokens ──────────────────────────────────────────────────────────────
const T = {
  surface:     '#ffffff',
  surface2:    '#f0ede6',
  border:      '#e4dfd5',
  text:        '#1a1814',
  textSecond:  '#6b6560',
  textMuted:   '#a09890',
  green:       '#2d6a4f',
  greenLight:  '#e8f5ee',
  amber:       '#b5722a',
  amberLight:  '#fdf3e7',
  red:         '#9b2335',
  redLight:    '#fbeaec',
  accent:      '#1a3a5c',
  accentLight: '#eaf0f7',
} as const;

// ── Icons ──────────────────────────────────────────────────────────────────────
function IconDoc() {
  return (
    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
    </svg>
  );
}
function IconClock() {
  return (
    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
    </svg>
  );
}
function IconTrends() {
  return (
    <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
    </svg>
  );
}
function IconSmallDoc() {
  return (
    <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
    </svg>
  );
}
function IconPlus() {
  return (
    <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path d="M12 4v16m8-8H4"/>
    </svg>
  );
}
function IconChevron({ up }: { up: boolean }) {
  return (
    <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
      style={{ transform: up ? 'rotate(180deg)' : undefined, transition: 'transform 0.18s ease', flexShrink: 0 }}>
      <path d="M5 15l7-7 7 7"/>
    </svg>
  );
}

// ── Props ──────────────────────────────────────────────────────────────────────
interface VerifySidebarProps {
  lens: "EXEC" | "COMPLIANCE" | "CONTRACT";
  onLensChange: (lensId: string) => void;
  documentType: DocumentTypeValue | '';
  setDocumentType: (v: DocumentTypeValue | '') => void;
  canRun: boolean;
  loading: boolean;
  onNewRun: () => void;
  result: ExecEvaluation | null;
  compositeScore: number | null;
  uploadedFilename: string | null;
}

export default function VerifySidebar({
  lens,
  onLensChange,
  documentType,
  setDocumentType,
  canRun,
  loading,
  onNewRun,
  result,
  compositeScore,
  uploadedFilename,
}: VerifySidebarProps) {
  const router = useRouter();
  const [docTypeOpen, setDocTypeOpen] = useState(false);

  const docTypeOptions = DOCUMENT_TYPE_OPTIONS.filter(o => Boolean(o.value));
  const docTypeLabel   = docTypeOptions.find(o => o.value === documentType)?.label ?? 'General / Other';

  const lensLabel = lens === 'EXEC' ? 'Executive' : lens === 'COMPLIANCE' ? 'Compliance' : 'Contract';

  const verdictColor = result
    ? result.verdict === 'PASS' ? T.green
    : result.verdict === 'WARN' ? T.amber
    : T.red
    : T.textMuted;
  const verdictBg = result
    ? result.verdict === 'PASS' ? T.greenLight
    : result.verdict === 'WARN' ? T.amberLight
    : T.redLight
    : T.surface2;
  const verdictLabel = result
    ? result.verdict === 'PASS' ? '✓ Stability Pass'
    : result.verdict === 'WARN' ? '⚠ Review Needed'
    : '✕ Fail'
    : null;

  const runTitle = uploadedFilename
    ? uploadedFilename.replace(/\.[^/.]+$/, '')
    : docTypeLabel;

  const NAV = [
    { label: 'All Analyses', icon: <IconDoc/>,    href: '/runs' },
    { label: 'Recent',       icon: <IconClock/>,  href: '/runs' },
    { label: 'Trends',       icon: <IconTrends/>, href: '/runs' },
  ];

  return (
    <aside style={{
      width: 260, background: T.surface, borderRight: `1px solid ${T.border}`,
      display: 'flex', flexDirection: 'column', position: 'fixed',
      height: '100vh', zIndex: 10, top: 0, left: 0, overflowY: 'auto',
    }}>

      {/* Wordmark */}
      <div style={{ padding: '28px 24px 20px', borderBottom: `1px solid ${T.border}`, flexShrink: 0 }}>
        <div style={{ fontFamily: 'inherit', fontSize: 19, letterSpacing: '-0.3px', color: T.text }}>
          Klaritee <span style={{ color: T.green }}>Verify</span>
          <span style={{
            display: 'inline-block', marginLeft: 7, fontSize: 10, fontWeight: 700,
            letterSpacing: '0.5px', textTransform: 'uppercase' as const,
            color: T.green, background: T.greenLight, padding: '2px 7px', borderRadius: 20,
          }}>BETA</span>
        </div>
      </div>

      {/* Navigation */}
      <div style={{ padding: '16px 0 8px', flexShrink: 0 }}>
        <div style={{
          padding: '0 16px 8px', fontSize: 10, fontWeight: 700,
          letterSpacing: '1px', textTransform: 'uppercase' as const, color: T.textMuted,
        }}>Navigation</div>
        {NAV.map(item => (
          <button
            key={item.label}
            onClick={() => router.push(item.href)}
            style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '9px 16px', margin: '1px 8px', width: 'calc(100% - 16px)',
              borderRadius: 8, border: 'none', background: 'none',
              fontSize: 14, color: T.textSecond, cursor: 'pointer',
              textAlign: 'left' as const, fontFamily: 'inherit',
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = T.surface2)}
            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
          >
            <span style={{ opacity: 0.6, flexShrink: 0 }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </div>

      {/* Recent Runs — only real data */}
      <div style={{ padding: '8px 0', flexShrink: 0 }}>
        <div style={{
          padding: '0 16px 8px', fontSize: 10, fontWeight: 700,
          letterSpacing: '1px', textTransform: 'uppercase' as const, color: T.textMuted,
        }}>Recent Runs</div>

        {result && compositeScore !== null ? (
          <div style={{ margin: '1px 8px', padding: '10px 16px', borderRadius: 8, background: T.accentLight }}>
            <div style={{
              fontSize: 13, color: T.text, fontWeight: 500,
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
            }}>
              {runTitle}
            </div>
            <div style={{ fontSize: 11, color: T.textMuted, marginTop: 2 }}>
              {lensLabel} · {result.reasons.length} flags
            </div>
            {verdictLabel && (
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                fontSize: 11, fontWeight: 600, padding: '2px 8px',
                borderRadius: 20, marginTop: 4,
                background: verdictBg, color: verdictColor,
              }}>
                {verdictLabel} · {compositeScore}
              </div>
            )}
          </div>
        ) : (
          <div style={{ padding: '8px 24px', fontSize: 12, color: T.textMuted, fontStyle: 'italic' }}>
            No runs yet
          </div>
        )}
      </div>

      {/* Spacer */}
      <div style={{ flex: 1 }}/>

      {/* Footer: doc type dropup + New Analysis */}
      <div style={{
        padding: 16, borderTop: `1px solid ${T.border}`,
        display: 'flex', flexDirection: 'column', gap: 8, flexShrink: 0,
      }}>
        {/* Doc type dropup */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setDocTypeOpen(p => !p)}
            style={{
              width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '9px 12px', border: `1px solid ${T.border}`, borderRadius: 8,
              background: T.surface, fontFamily: 'inherit', fontSize: 13,
              fontWeight: 500, color: T.textSecond, cursor: 'pointer',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <IconSmallDoc/>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 148 }}>
                {docTypeLabel}
              </span>
            </span>
            <IconChevron up={docTypeOpen}/>
          </button>
          {docTypeOpen && (
            <div style={{
              position: 'absolute', bottom: 'calc(100% + 6px)', left: 0, right: 0,
              background: T.surface, border: `1px solid ${T.border}`, borderRadius: 10,
              boxShadow: '0 -4px 20px rgba(0,0,0,0.08)', zIndex: 20,
              maxHeight: 320, overflowY: 'auto',
            }}>
              {docTypeOptions.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => { setDocumentType(opt.value as DocumentTypeValue); setDocTypeOpen(false); }}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    width: '100%', padding: '10px 14px', textAlign: 'left' as const,
                    border: 'none', background: documentType === opt.value ? T.surface2 : 'none',
                    fontFamily: 'inherit', fontSize: 13,
                    fontWeight: documentType === opt.value ? 600 : 400,
                    color: T.textSecond, cursor: 'pointer',
                  }}
                >
                  {opt.label}
                  {documentType === opt.value && (
                    <span style={{ color: T.green, fontSize: 12 }}>✓</span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* New Analysis button */}
        <button
          onClick={onNewRun}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 8, padding: 10, background: T.text, color: 'white',
            border: 'none', borderRadius: 8, fontFamily: 'inherit',
            fontSize: 14, fontWeight: 500, cursor: 'pointer',
            transition: 'opacity 0.15s',
          }}
          onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
          onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
        >
          <IconPlus/> New Analysis
        </button>
      </div>
    </aside>
  );
}