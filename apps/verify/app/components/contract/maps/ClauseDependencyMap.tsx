"use client";

import React, { useEffect, useRef } from "react";
import type { CrossReference, ContractFinding } from "@/app/lib/verify/lenses/contract/types";

type Props = {
  crossReferences: CrossReference[];
  findings: ContractFinding[];
};

const SEV_COLORS: Record<string, { color: string; light: string }> = {
  CRITICAL: { color: "#7a1f2e", light: "rgba(122,31,46,0.12)" },
  HIGH: { color: "#8b4a0e", light: "rgba(139,74,14,0.10)" },
  MED: { color: "#c49a1a", light: "rgba(196,154,26,0.10)" },
  LOW: { color: "#1e4d35", light: "rgba(30,77,53,0.08)" },
};
const NEUTRAL = { color: "#9c9484", light: "rgba(156,148,132,0.10)" };

function highestSeverityForNode(sectionId: string, findings: ContractFinding[]) {
  const order = ["CRITICAL", "HIGH", "MED", "LOW"];
  for (const sev of order) {
    if (findings.some((f) => f.severity === sev && f.occurrences.some((o) => o.id?.includes(sectionId))))
      return sev;
  }
  return null;
}

// Seeded pseudo-random for deterministic jitter
function seededRand(seed: number) {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

export default function ClauseDependencyMap({ crossReferences, findings }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Collect unique nodes
    const nodeSet = new Set<string>();
    for (const ref of crossReferences) {
      nodeSet.add(ref.fromSectionId);
      nodeSet.add(ref.toSectionId);
    }
    const nodes = [...nodeSet];

    if (nodes.length === 0) {
      ctx.font = '13px "DM Sans", sans-serif';
      ctx.fillStyle = "#9c9484";
      ctx.textAlign = "center";
      ctx.fillText("No cross-references detected.", W / 2, H / 2);
      return;
    }

    // Count incoming edges to size nodes
    const inDegree = new Map<string, number>();
    for (const ref of crossReferences) {
      inDegree.set(ref.toSectionId, (inDegree.get(ref.toSectionId) || 0) + 1);
    }

    // Position nodes in a circle
    const cx = W / 2;
    const cy = H / 2;
    const radius = Math.min(W, H) * 0.36;

    const nodePositions = nodes.map((id, i) => {
      const angle = ((i * 360) / nodes.length - 90) * (Math.PI / 180);
      return {
        id,
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      };
    });
    const posMap = new Map(nodePositions.map((n) => [n.id, n]));

    // Draw edges
    crossReferences.forEach((ref, i) => {
      const from = posMap.get(ref.fromSectionId);
      const to = posMap.get(ref.toSectionId);
      if (!from || !to) return;

      const isCritical = !ref.isResolved;
      const mx = (from.x + to.x) / 2 + (seededRand(i) - 0.5) * 30;
      const my = (from.y + to.y) / 2 + (seededRand(i + 100) - 0.5) * 30;

      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(mx, my, to.x, to.y);
      ctx.strokeStyle = isCritical ? "rgba(139,74,14,0.5)" : "rgba(180,165,140,0.35)";
      ctx.lineWidth = isCritical ? 1.8 : 1;
      ctx.stroke();
    });

    // Draw nodes
    nodePositions.forEach((node) => {
      const incoming = inDegree.get(node.id) || 0;
      const sev = highestSeverityForNode(node.id, findings);
      const c = sev ? SEV_COLORS[sev] : NEUTRAL;
      const isHighDep = incoming >= 3;
      const r = isHighDep ? 18 : incoming >= 2 ? 15 : 12;

      ctx.save();
      ctx.shadowColor = c.color;
      ctx.shadowBlur = isHighDep ? 16 : 6;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.fillStyle = c.light;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = c.color;
      ctx.lineWidth = isHighDep ? 2 : 1.5;
      ctx.stroke();

      ctx.font = `700 ${r > 14 ? "12" : "10"}px "DM Sans", sans-serif`;
      ctx.fillStyle = c.color;
      ctx.textAlign = "center";
      ctx.fillText(node.id, node.x, node.y + 4);
    });

  }, [crossReferences, findings]);

  if (crossReferences.length === 0) {
    return (
      <div style={{ fontSize: 12, color: "#9c9484", fontFamily: '"DM Sans", sans-serif' }}>
        No cross-references detected.
      </div>
    );
  }

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={400}
        height={280}
        style={{ width: "100%", height: "auto", display: "block" }}
      />

      {/* Legend */}
      <div style={{
        display: "flex",
        gap: 14,
        justifyContent: "center",
        marginTop: 12,
        fontFamily: '"DM Sans", sans-serif',
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#9c9484" }}>
          <span style={{ display: "inline-block", width: 20, height: 2, background: "#8b4a0e", borderRadius: 1 }} />
          Critical dependency
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#9c9484" }}>
          <span style={{ display: "inline-block", width: 20, height: 1, background: "#c8c0b0", borderRadius: 1 }} />
          Standard reference
        </div>
      </div>
    </div>
  );
}