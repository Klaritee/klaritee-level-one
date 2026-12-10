"use client";

import React, { useEffect, useRef } from "react";
import type { ContractFinding } from "@/app/lib/verify/lenses/contract/types";

type Props = {
  findings: ContractFinding[];
  vendorLeverage: number;
  customerLeverage: number;
};

// Vendor-favorable categories go right, customer go left
const VENDOR_CATS = new Set(["liability", "economic", "termination", "indemnification", "warranty"]);
const CUSTOMER_CATS = new Set(["obligation", "structural", "ip", "confidentiality", "privacy"]);

const SEV_COLORS = {
  CRITICAL: { color: "#7a1f2e", light: "rgba(122,31,46,0.12)", stroke: "rgba(122,31,46,0.6)" },
  HIGH: { color: "#8b4a0e", light: "rgba(139,74,14,0.10)", stroke: "rgba(139,74,14,0.55)" },
  MED: { color: "#c49a1a", light: "rgba(196,154,26,0.10)", stroke: "rgba(196,154,26,0.5)" },
  LOW: { color: "#1e4d35", light: "rgba(30,77,53,0.08)", stroke: "rgba(30,77,53,0.4)" },
  NEUTRAL: { color: "#9c9484", light: "rgba(156,148,132,0.10)", stroke: "rgba(156,148,132,0.45)" },
};

const SEV_ORDER = ["CRITICAL", "HIGH", "MED", "LOW"];

export default function PowerTopology({ findings, vendorLeverage, customerLeverage }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Group findings by category
    const catMap = new Map<string, { severity: string; count: number }>();
    for (const f of findings) {
      const cat = (f.contractCategory ?? "other").toLowerCase();
      const existing = catMap.get(cat);
      if (!existing) {
        catMap.set(cat, { severity: f.severity, count: 1 });
      } else {
        existing.count += 1;
        if (SEV_ORDER.indexOf(f.severity) < SEV_ORDER.indexOf(existing.severity)) {
          existing.severity = f.severity;
        }
      }
    }

    // Build bubbles
    const bubbles: { label: string; x: number; y: number; r: number; c: typeof SEV_COLORS.NEUTRAL }[] = [];

    if (catMap.size > 0) {
      const entries = [...catMap.entries()];
      entries.forEach(([cat, data], i) => {
        const c = SEV_COLORS[data.severity as keyof typeof SEV_COLORS] ?? SEV_COLORS.NEUTRAL;
        const r = Math.min(14 + data.count * 8, 38);
        const isVendor = VENDOR_CATS.has(cat);
        const isCustomer = CUSTOMER_CATS.has(cat);

        // Spread positions deterministically based on index
        const seed = i / Math.max(entries.length, 1);
        const baseX = isVendor
          ? 0.58 + (seed % 0.22)
          : isCustomer
          ? 0.18 + (seed % 0.20)
          : 0.44 + (seed % 0.12);
        const baseY = 0.18 + seed * 0.64;

        const label = cat.charAt(0).toUpperCase() + cat.slice(1);
        bubbles.push({ label, x: baseX, y: Math.max(0.12, Math.min(0.88, baseY)), r, c });
      });
    } else {
      // Placeholder bubbles when no findings
      bubbles.push(
        { label: "Liability", x: 0.62, y: 0.28, r: 36, c: SEV_COLORS.HIGH },
        { label: "Term", x: 0.72, y: 0.68, r: 28, c: SEV_COLORS.HIGH },
        { label: "SLA", x: 0.50, y: 0.60, r: 24, c: SEV_COLORS.HIGH },
        { label: "Fees", x: 0.28, y: 0.30, r: 20, c: SEV_COLORS.LOW },
        { label: "Use", x: 0.18, y: 0.65, r: 17, c: SEV_COLORS.LOW },
        { label: "IP", x: 0.40, y: 0.22, r: 16, c: SEV_COLORS.NEUTRAL },
        { label: "General", x: 0.20, y: 0.45, r: 12, c: SEV_COLORS.LOW },
      );
    }

    // Center divider
    const midX = W * 0.5;
    ctx.beginPath();
    ctx.moveTo(midX, 18);
    ctx.lineTo(midX, H - 18);
    ctx.strokeStyle = "rgba(200,190,175,0.45)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 5]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Side labels
    ctx.font = '600 9px "DM Sans", sans-serif';
    ctx.fillStyle = "rgba(92,87,72,0.5)";
    ctx.textAlign = "center";
    ctx.fillText("CUSTOMER SIDE", midX * 0.5, 13);
    ctx.fillText("VENDOR SIDE", midX + midX * 0.5, 13);

    // Draw bubbles
    bubbles.forEach((b) => {
      const x = b.x * W;
      const y = b.y * H;

      ctx.save();
      ctx.shadowColor = b.c.stroke;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = b.c.light;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(x, y, b.r, 0, Math.PI * 2);
      ctx.strokeStyle = b.c.stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `600 ${b.r > 26 ? "11" : "10"}px "DM Sans", sans-serif`;
      ctx.fillStyle = b.c.color;
      ctx.textAlign = "center";
      ctx.fillText(b.label, x, y + 4);
    });

  }, [findings, vendorLeverage, customerLeverage]);

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={480}
        height={260}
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
        {[
          { label: "Favors Customer", color: "#1e4d35" },
          { label: "Balanced", color: "#c8c0b0" },
          { label: "Favors Vendor", color: "#8b4a0e" },
        ].map((item) => (
          <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#9c9484" }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: item.color, display: "inline-block" }} />
            {item.label}
          </div>
        ))}
      </div>

      {/* Leverage footer */}
      <div style={{
        marginTop: 12,
        paddingTop: 12,
        borderTop: "1px solid #e8e2d8",
        display: "flex",
        justifyContent: "space-between",
        fontSize: 11,
        color: "#9c9484",
        fontFamily: '"DM Sans", sans-serif',
      }}>
        <span>Customer leverage: <strong style={{ color: "#18160f" }}>{customerLeverage}%</strong></span>
        <span>Vendor leverage: <strong style={{ color: "#18160f" }}>{vendorLeverage}%</strong></span>
      </div>
    </div>
  );
}