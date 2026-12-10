"use client";

import React, { useEffect, useRef } from "react";

type Dimensions = {
  structural: number;
  obligation: number;
  temporal: number;
  liability: number;
  economic: number;
};

type Props = {
  dimensions: Dimensions;
  size?: number;
};

const LABELS = ["Structural", "Obligation", "Temporal", "Liability", "Economic"];
const BENCH = [0.88, 0.82, 0.85, 0.80, 0.90];

export default function IntegrityPentagon({ dimensions, size = 300 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const scores = [
    dimensions.structural / 100,
    dimensions.obligation / 100,
    dimensions.temporal / 100,
    dimensions.liability / 100,
    dimensions.economic / 100,
  ];

  const composite = Math.round(
    (dimensions.structural + dimensions.obligation + dimensions.temporal +
      dimensions.liability + dimensions.economic) / 5
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const cx = W / 2;
    const cy = H / 2 + 10;
    const R = Math.min(W, H) * 0.36;
    const n = 5;
    const angleOffset = -Math.PI / 2;

    ctx.clearRect(0, 0, W, H);

    function pt(i: number, r: number) {
      const a = (2 * Math.PI * i / n) + angleOffset;
      return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
    }

    // Grid rings
    [0.25, 0.5, 0.75, 1.0].forEach((frac) => {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const p = pt(i, R * frac);
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.strokeStyle = frac === 1.0 ? "rgba(180,170,155,0.5)" : "rgba(200,190,175,0.25)";
      ctx.lineWidth = frac === 1.0 ? 1.2 : 0.8;
      ctx.stroke();
    });

    // Spokes
    for (let i = 0; i < n; i++) {
      const p = pt(i, R);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = "rgba(200,190,175,0.3)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Benchmark polygon
    ctx.beginPath();
    BENCH.forEach((v, i) => {
      const p = pt(i, R * v);
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(180,160,120,0.08)";
    ctx.fill();
    ctx.strokeStyle = "rgba(154,124,58,0.35)";
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Score polygon with glow
    ctx.save();
    ctx.shadowColor = "rgba(30,77,53,0.3)";
    ctx.shadowBlur = 16;
    ctx.beginPath();
    scores.forEach((v, i) => {
      const p = pt(i, R * v);
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(30,77,53,0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(30,77,53,0.75)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Vertex dots
    scores.forEach((v, i) => {
      const p = pt(i, R * v);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#1e4d35";
      ctx.fill();
      ctx.strokeStyle = "white";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Labels
    ctx.font = '600 11px "DM Sans", sans-serif';
    ctx.fillStyle = "#5c5748";
    ctx.textAlign = "center";
    LABELS.forEach((label, i) => {
      const p = pt(i, R + 22);
      ctx.fillText(label, p.x, p.y + 4);
    });

  }, [dimensions, size]);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      {/* Canvas + center score */}
      <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 14 }}>
        <canvas
          ref={canvasRef}
          width={size}
          height={Math.round(size * 0.9)}
          style={{ display: "block" }}
        />
        <div style={{
          position: "absolute",
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: 32,
          fontWeight: 600,
          color: "#18160f",
          pointerEvents: "none",
        }}>
          {composite}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: "flex", gap: 16, justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#9c9484", fontFamily: '"DM Sans", sans-serif' }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#1e4d35", opacity: 0.8, display: "inline-block" }} />
          This Contract
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#9c9484", fontFamily: '"DM Sans", sans-serif' }}>
          <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#c8c0b0", display: "inline-block" }} />
          Market Benchmark
        </div>
      </div>
    </div>
  );
}