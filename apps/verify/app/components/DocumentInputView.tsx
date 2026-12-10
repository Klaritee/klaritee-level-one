"use client";

import React, { useRef } from "react";
import { type DocumentTypeValue } from "../lib/evaluationState";

const T = {
  surface:    '#ffffff',
  surface2:   '#f0ede6',
  border:     '#e4dfd5',
  text:       '#1a1814',
  textSecond: '#6b6560',
  textMuted:  '#a09890',
  green:      '#2d6a4f',
  greenMid:   '#52b788',
} as const;

function UploadIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      style={{ verticalAlign: '-2px', marginRight: 4 }}>
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5"
      style={{ marginRight: 6 }}>
      <rect x="2" y="9" width="3" height="5" rx="0.5"/>
      <rect x="6.5" y="5" width="3" height="9" rx="0.5"/>
      <rect x="11" y="2" width="3" height="12" rx="0.5"/>
    </svg>
  );
}

interface DocumentInputViewProps {
  text: string;
  setText: (v: string) => void;
  uploadingFile: string | null;
  uploadedFilename: string | null;
  canRun: boolean;
  loading: boolean;
  onEvaluate: () => void;
  onFileUpload: (file: File) => void;
  onDrop: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
}

export default function DocumentInputView({
  text,
  setText,
  uploadingFile,
  uploadedFilename,
  canRun,
  loading,
  onEvaluate,
  onFileUpload,
  onDrop,
  onDragOver,
}: DocumentInputViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div style={{
      background: T.surface, border: `1px solid ${T.border}`,
      borderRadius: 12, overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 22px', borderBottom: `1px solid ${T.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <span style={{ fontSize: 13, color: T.textMuted }}>
          {uploadedFilename ? `📄 ${uploadedFilename}` : 'Paste or upload document text'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {text.length > 0 && (
            <span style={{ fontSize: 12, color: T.textMuted }}>
              {text.length.toLocaleString()} chars
            </span>
          )}
          <button
            onClick={() => fileInputRef.current?.click()}
            style={{
              display: 'flex', alignItems: 'center', padding: '5px 12px',
              border: `1px solid ${T.border}`, borderRadius: 7, background: T.surface,
              fontSize: 12, color: T.textSecond, cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <UploadIcon/> Upload file
          </button>
        </div>
      </div>

      {/* Drop zone + textarea */}
      <div onDrop={onDrop} onDragOver={onDragOver} style={{ position: 'relative' }}>
        {uploadingFile && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
            justifyContent: 'center', background: 'rgba(247,245,240,0.92)',
            fontSize: 13, color: T.textSecond, fontWeight: 500, zIndex: 5,
            border: `2px dashed ${T.border}`, borderRadius: 0,
          }}>
            Extracting text from {uploadingFile}…
          </div>
        )}
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder={`Upload Doc, PDF, or Paste Text`}
          style={{
            width: '100%', minHeight: 360, padding: '24px 28px',
            border: 'none', outline: 'none', resize: 'vertical',
            fontFamily: 'inherit', fontSize: 14, lineHeight: 1.85,
            color: T.textSecond, background: 'transparent', boxSizing: 'border-box',
          }}
        />
      </div>

      {/* Footer */}
      <div style={{
        padding: '14px 22px', borderTop: `1px solid ${T.border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <span style={{ fontSize: 12, color: T.textMuted }}>
          Max 150,000 characters
          {text.length > 0 && ` · ${(150000 - text.length).toLocaleString()} remaining`}
        </span>
        <button
          onClick={onEvaluate}
          disabled={!canRun || loading}
          style={{
            display: 'flex', alignItems: 'center', padding: '9px 20px',
            background: canRun && !loading ? T.text : T.border,
            color: canRun && !loading ? 'white' : T.textMuted,
            border: 'none', borderRadius: 8, fontFamily: 'inherit',
            fontSize: 14, fontWeight: 500,
            cursor: canRun && !loading ? 'pointer' : 'not-allowed',
            transition: 'all 0.15s',
          }}
        >
          {loading ? '⟳ Analyzing…' : <><ChartIcon/>Run Analysis</>}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,.doc,.txt,.md"
        style={{ display: 'none' }}
        onChange={e => {
          const f = e.target.files?.[0];
          if (f) onFileUpload(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}