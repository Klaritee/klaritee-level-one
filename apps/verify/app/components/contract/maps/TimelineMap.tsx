"use client";

import React from "react";
import type { TimelineEvent, ContractFinding } from "@/app/lib/verify/lenses/contract/types";

type Props = {
  events: TimelineEvent[];
  findings: ContractFinding[];
};

function isUndefined(ev: TimelineEvent): boolean {
  const label = ev.label?.toLowerCase() ?? "";
  const ref = ev.timeReference?.toLowerCase() ?? "";
  return (
    ref.includes("undefined") ||
    ref.includes("not found") ||
    ref.includes("no ") ||
    label.includes("undefined") ||
    ev.type === "renewal" ||
    ev.type === "expiration"
  );
}

function getNodeStyle(ev: TimelineEvent, index: number): {
  bg: string;
  glow: boolean;
  pulse: boolean;
} {
  if (index === 0) return { bg: "#18160f", glow: false, pulse: false };
  if (ev.type === "effective_date") return { bg: "#18160f", glow: false, pulse: false };
  if (ev.label?.toLowerCase().includes("today") || ev.label?.toLowerCase().includes("review"))
    return { bg: "#1e4d35", glow: true, pulse: true };
  if (isUndefined(ev)) return { bg: "#c8c0b0", glow: false, pulse: false };
  return { bg: "#c8c0b0", glow: false, pulse: false };
}

function findingForEvent(ev: TimelineEvent, findings: ContractFinding[]): ContractFinding | undefined {
  return findings.find((f) =>
    f.occurrences.some(
      (o) =>
        (o.start >= ev.sourceSpan.start && o.start <= ev.sourceSpan.end) ||
        (o.end >= ev.sourceSpan.start && o.end <= ev.sourceSpan.end)
    )
  );
}

// Synthetic timeline items when no real events exist
const SYNTHETIC_ITEMS = [
  { label: "Effective Date", desc: "Agreement becomes binding on both parties", nodeType: "past" },
  { label: "Today — Review Window", desc: "Final opportunity to negotiate before execution", nodeType: "now" },
  { label: "Auto-Renewal Trigger", desc: "No renewal date specified — potentially perpetual", nodeType: "future", warn: true },
  { label: "Term End", desc: "No expiration date found in the document", nodeType: "dim", warn: true },
];

export default function TimelineMap({ events, findings }: Props) {
  const hasSyntheticNeeds = events.length === 0 ||
    !events.some((e) => e.type === "effective_date" || e.type === "renewal" || e.type === "expiration");

  const items = hasSyntheticNeeds
    ? SYNTHETIC_ITEMS.map((s) => ({
        id: s.label,
        label: s.label,
        desc: s.desc,
        nodeType: s.nodeType,
        warn: (s as { warn?: boolean }).warn ?? false,
        finding: undefined as ContractFinding | undefined,
      }))
    : events.map((ev, i) => {
        const undef = isUndefined(ev);
        const finding = findingForEvent(ev, findings);
        const nodeStyle = getNodeStyle(ev, i);
        return {
          id: ev.id,
          label: ev.label,
          desc: ev.timeReference,
          nodeType: nodeStyle.pulse ? "now" : nodeStyle.bg === "#18160f" ? "past" : "future",
          warn: undef,
          finding,
        };
      });

  return (
    <div style={{ position: "relative", paddingLeft: 28 }}>
      {/* Spine */}
      <div style={{
        position: "absolute",
        left: 9,
        top: 8,
        bottom: 8,
        width: 1,
        background: "linear-gradient(to bottom, #c8c0b0, #e2ddd4)",
      }} />

      {items.map((item, i) => {
        const nodeBg = item.nodeType === "past" ? "#18160f"
          : item.nodeType === "now" ? "#1e4d35"
          : item.nodeType === "dim" ? "#e2ddd4"
          : "#c8c0b0";

        return (
          <div key={item.id} style={{
            position: "relative",
            marginBottom: i < items.length - 1 ? 20 : 0,
            display: "flex",
            gap: 16,
            alignItems: "flex-start",
          }}>
            {/* Node */}
            <div style={{
              position: "absolute",
              left: -22,
              top: 3,
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: nodeBg,
              flexShrink: 0,
              boxShadow: item.nodeType === "now"
                ? `0 0 0 3px #ffffff, 0 0 0 5px rgba(30,77,53,0.2)`
                : `0 0 0 3px #ffffff`,
            }} />

            {/* Content */}
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: 12,
                fontWeight: 600,
                color: item.nodeType === "now" ? "#1e4d35" : "#18160f",
                marginBottom: 3,
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontFamily: '"DM Sans", sans-serif',
              }}>
                {item.label}
                {item.warn && (
                  <span style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 10,
                    color: "#8b4a0e",
                    fontWeight: 700,
                  }}>
                    <span style={{
                      display: "inline-block",
                      width: 10,
                      height: 10,
                      background: "#8b4a0e",
                      clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
                      opacity: 0.85,
                    }} />
                    Undefined
                  </span>
                )}
              </div>
              <div style={{
                fontSize: 11.5,
                color: "#9c9484",
                lineHeight: 1.5,
                fontFamily: '"DM Sans", sans-serif',
              }}>
                {item.desc}
              </div>
              {item.finding && (
                <div style={{
                  fontSize: 10,
                  marginTop: 3,
                  color: "#8b4a0e",
                  fontWeight: 600,
                  fontFamily: '"DM Sans", sans-serif',
                }}>
                  {item.finding.code}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}