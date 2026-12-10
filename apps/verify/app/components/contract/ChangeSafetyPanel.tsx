"use client";

import React from "react";
import { useTheme } from "@/app/providers/ThemeProvider";
import type { ChangeSafetyReport } from "@/app/lib/verify/lenses/contract/changeSafety/analyzeChangeSafety";
import type { Section } from "@/app/lib/verify/lenses/contract/types";
import { CONTRACT_DETECTOR_MAP } from "@/app/lib/verify/lenses/contract/detectors/registry";
import Badge from "@/app/components/ui/Badge";
import EmptyState from "@/app/components/ui/EmptyState";

export default function ChangeSafetyPanel({ report, sections, onSectionSelect }: { report: ChangeSafetyReport | null; sections: Section[]; onSectionSelect: (index: number) => void }) {
  const { colors } = useTheme();

  return (
    <div>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>Change safety</div>
      <div style={{ color: colors.textMuted, fontSize: 12, marginBottom: 12 }}>Check whether editing one section requires rerunning detectors or revisiting linked clauses.</div>
      <select onChange={(event) => onSectionSelect(Number(event.target.value))} defaultValue="" style={{ width: "100%", borderRadius: 12, padding: 12, border: `1px solid ${colors.borderLight}`, background: colors.altCardBg, color: colors.text, marginBottom: 12 }}>
        <option value="" disabled>Select a section to inspect</option>
        {sections.map((section, index) => <option key={section.id} value={index}>{section.number} {section.title}</option>)}
      </select>
      {!report ? <EmptyState title="No change safety report" description="Select a section above to see downstream impact and affected detectors." /> : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <Badge tone={report.riskLevel === "high" ? "critical" : report.riskLevel === "med" ? "high" : "pass"}>{report.riskLevel} risk</Badge>
            <span style={{ fontSize: 12, color: colors.textMuted }}>{report.affectedSections.length} affected section(s)</span>
          </div>
          <div style={{ background: colors.accentBlueSoft, border: `1px solid ${colors.borderLight}`, borderRadius: 12, padding: 12 }}>{report.warning}</div>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Affected sections</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {report.affectedSections.map((item, index) => (
                <div key={index} style={{ border: `1px solid ${colors.borderLight}`, borderRadius: 12, padding: 12, background: colors.altCardBg }}>
                  <div style={{ fontWeight: 600 }}>{item.section.number} {item.section.title}</div>
                  <div style={{ color: colors.textMuted, marginTop: 4 }}>{item.explanation}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>Detectors to rerun</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {report.affectedDetectors.map((code) => <Badge key={code}>{CONTRACT_DETECTOR_MAP.get(code)?.title ?? code}</Badge>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
