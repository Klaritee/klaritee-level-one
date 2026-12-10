// @ts-nocheck
"use client";

import React, { useRef } from "react";
import { colors, DOCUMENT_TYPE_OPTIONS, type DocumentTypeValue } from "../lib/evaluationState";

interface EvaluationFormProps {
  text: string;
  setText: (v: string) => void;
  currentLens: string;
  onLensChange: (lens: string) => void;
  documentType: DocumentTypeValue | '';
  setDocumentType: (v: DocumentTypeValue | '') => void;
  uploadingFile: string | null;
  uploadedFilename: string | null;
  canRun: boolean;
  loading: boolean;
  onEvaluate: () => void;
  onFileUpload: (file: File) => void;
  onDrop: (e: React.DragEvent) => void;
  onDragOver: (e: React.DragEvent) => void;
}

export default function EvaluationForm({
  text, setText, currentLens, onLensChange, documentType, setDocumentType,
  uploadingFile, uploadedFilename, canRun, loading,
  onEvaluate, onFileUpload, onDrop, onDragOver,
}: EvaluationFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div suppressHydrationWarning style={{ height: "100%", display: "flex", flexDirection: "column", padding: 24, gap: 16 }}>
      <input ref={fileInputRef} type="file" accept=".pdf,.docx,.doc,.txt,.md" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFileUpload(f); e.target.value = ""; }} />
      <div onDrop={onDrop} onDragOver={onDragOver} style={{ position: "relative", flex: 1 }}>
        {uploadingFile && (
          <div style={{ position: "absolute", inset: 0, backgroundColor: colors.uploadOverlay, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 10, border: `2px dashed ${colors.border}` }}>
            <span style={{ fontSize: 13, color: colors.textDim }}>Extracting text from {uploadingFile}...</span>
          </div>
        )}
        {!text && !uploadingFile && (
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none", zIndex: 5 }}>
            <button onClick={() => fileInputRef.current?.click()} style={{ fontSize: 12, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 6, padding: "8px 16px", cursor: "pointer", pointerEvents: "auto" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: 4 }}><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg> Upload file</button>
          </div>
        )}
        <textarea value={text} onChange={(e) => { setText(e.target.value); }} placeholder="Upload Doc, PDF, or Paste Text"
          style={{ width: "100%", height: "100%", minHeight: 200, backgroundColor: colors.cardBg, border: `1px solid ${colors.border}`, borderRadius: 8, padding: 16, fontSize: 14, color: colors.textMuted, resize: "none", outline: "none", boxSizing: "border-box" }} />
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {text && (
            <button onClick={() => fileInputRef.current?.click()} style={{ fontSize: 11, color: colors.textDim, backgroundColor: "transparent", border: `1px solid ${colors.borderLight}`, borderRadius: 4, padding: "4px 10px", cursor: "pointer" }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: 4 }}><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg> Upload file</button>
          )}
          {uploadedFilename && (<span style={{ fontSize: 10, color: colors.textDim }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-2px", marginRight: 4 }}><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg> {uploadedFilename}</span>)}
        </div>
        <span style={{ fontSize: 10, color: colors.textDim }}>{text.length.toLocaleString()} chars</span>
      </div>
      <button onClick={onEvaluate} disabled={!canRun || loading}
        style={{ width: "100%", backgroundColor: canRun && !loading ? colors.btnPrimaryBg : colors.btnDisabledBg, color: canRun && !loading ? colors.btnPrimaryText : colors.textDim, fontWeight: 500, padding: "14px 16px", borderRadius: 8, border: "none", cursor: canRun && !loading ? "pointer" : "not-allowed", fontSize: 14 }}>
        {loading ? "Analyzing..." : "Run Analysis"}
      </button>
    </div>
  );
}
