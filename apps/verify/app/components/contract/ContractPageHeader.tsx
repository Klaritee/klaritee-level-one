"use client";

import React from "react";
import PageSection from "@/app/components/ui/PageSection";
import SectionHeader from "@/app/components/ui/SectionHeader";
import SurfaceCard from "@/app/components/ui/SurfaceCard";
import styles from "@/app/styles/contracts.module.css";

type Props = {
  contractTypeLabel: string;
  contractTypeDescription: string;
  contractTypeOptions: Array<{ value: string; label: string }>;
  contractText: string;
  intentText: string;
  contractType: string;
  loading: boolean;
  uploadingFile: string | null;
  uploadedFilename: string | null;
  onContractTextChange: (value: string) => void;
  onIntentTextChange: (value: string) => void;
  onContractTypeChange: (value: string) => void;
  onRun: () => void;
  onReset: () => void;
  onUploadClick: () => void;
};

export default function ContractPageHeader(props: Props) {
  const {
    contractTypeLabel,
    contractTypeDescription,
    contractTypeOptions,
    contractText,
    intentText,
    contractType,
    loading,
    uploadingFile,
    uploadedFilename,
    onContractTextChange,
    onIntentTextChange,
    onContractTypeChange,
    onRun,
    onReset,
    onUploadClick,
  } = props;

  return (
    <PageSection>
      <div style={{ background: "#f7f5f0" }}>
      <SectionHeader
        eyebrow="1. Page header"
        title="Review a contract as a working document"
        description={`Upload or paste the agreement, select the contract profile, and run analysis without changing the underlying evaluation pipeline. Current profile: ${contractTypeLabel}.`}
        actions={<button className={styles.secondaryButton} onClick={onReset} type="button">New run</button>}
      />
      <div className={styles.headerRow}>
        <SurfaceCard padding="spacious" style={{ background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 16, padding: "24px 28px", boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03)" }}>
          <div className={styles.inputGrid}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase", color: "#a09890", marginBottom: 8 }}>Contract source</div>
              <textarea
                className={styles.textarea}
                style={{ background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 8, fontSize: 14, color: "#1a1814", lineHeight: 1.7, padding: "16px 18px", resize: "vertical" }}
                value={contractText}
                onChange={(event) => onContractTextChange(event.target.value)}
                placeholder="Upload a file or paste contract text"
              />
            </div>
            <div className={styles.buttonRow}>
              <button className={styles.secondaryButton} style={{ background: "#f0ede6", border: "1px solid #e4dfd5", borderRadius: 7, fontSize: 13, color: "#6b6560", fontWeight: 500, padding: "8px 14px" }} onClick={onUploadClick} type="button">Upload file</button>
              {uploadedFilename ? <span className={styles.metaText}>{uploadedFilename}</span> : null}
              {uploadingFile ? <span className={styles.metaText}>Extracting text from {uploadingFile}…</span> : null}
              <span className={styles.metaText}>{contractText.length.toLocaleString()} characters</span>
            </div>
          </div>
        </SurfaceCard>
        <SurfaceCard padding="spacious" style={{ background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 16, padding: "24px 28px", boxShadow: "0 1px 4px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.03)" }}>
          <div className={styles.inputGrid}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase", color: "#a09890", marginBottom: 8 }}>Contract profile</div>
              <select
                className={styles.select}
                style={{ background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 8, fontSize: 14, color: "#1a1814", padding: "10px 12px", width: "100%" }}
                value={contractType}
                onChange={(event) => onContractTypeChange(event.target.value)}
              >
                {contractTypeOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <div className={styles.metaText} style={{ marginTop: 8 }}>{contractTypeDescription}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.6px", textTransform: "uppercase", color: "#a09890", marginBottom: 8 }}>Desired outcomes</div>
              <textarea
                className={styles.textarea}
                style={{ minHeight: 130, background: "#ffffff", border: "1px solid #e4dfd5", borderRadius: 8, fontSize: 14, color: "#1a1814", lineHeight: 1.7, padding: "16px 18px", resize: "vertical" }}
                value={intentText}
                onChange={(event) => onIntentTextChange(event.target.value)}
                placeholder="One intent statement per line"
              />
            </div>
            <div className={styles.buttonRow}>
              <button
                className={styles.primaryButton}
                style={{ width: "100%", padding: 11, background: "#1a1814", color: "#ffffff", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 500, marginTop: 12 }}
                onClick={onRun}
                type="button"
                disabled={!contractText.trim() || loading}
              >
                {loading ? "Analyzing…" : "Run analysis"}
              </button>
              <span className={styles.metaText}>Selected profile maps directly to the API contractType field.</span>
            </div>
          </div>
        </SurfaceCard>
      </div>
      </div>
    </PageSection>
  );
}
