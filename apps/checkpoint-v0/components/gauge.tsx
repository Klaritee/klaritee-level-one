// components/gauge.tsx
"use client";

import React from "react";

type GaugeVariant = "sir" | "nmr" | "tv" | "default";

type GaugeProps = {
  value: number; // 0–100
  label: string;
  subtitle?: string;
  variant?: GaugeVariant;
};

export default function Gauge({
  value,
  label,
  subtitle,
  variant = "default",
}: GaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));

  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  // Base colors — tuned for the “purple lab” vibe but slightly varied
  const strokeColor =
    variant === "sir"
      ? "rgb(129, 230, 217)" // teal-ish
      : variant === "nmr"
      ? "rgb(196, 181, 253)" // soft purple
      : variant === "tv"
      ? "rgb(251, 191, 36)" // amber
      : "rgb(94, 234, 212)";

  // Variant-specific motion signatures (very subtle)
  const motionClass =
    variant === "sir"
      ? "group-hover:-translate-y-0.5"
      : variant === "nmr"
      ? "group-hover:-translate-y-0.5 group-hover:rotate-[0.5deg]"
      : variant === "tv"
      ? "group-hover:translate-y-0.5 group-hover:scale-[1.03]"
      : "group-hover:-translate-y-0.5";

  return (
    <div className="group flex flex-col items-center">
      <div className="flex flex-col items-center mb-2">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
          {label}
        </p>
        {subtitle && (
          <p className="mt-1 text-[11px] text-slate-500 text-center max-w-[11rem]">
            {subtitle}
          </p>
        )}
      </div>

      <div
        className={`relative h-24 w-24 sm:h-28 sm:w-28 rounded-full bg-slate-950/80 border border-slate-800/80 flex items-center justify-center overflow-hidden shadow-[0_0_18px_rgba(15,23,42,0.9)] transition-all duration-300 ${motionClass} group-hover:shadow-[0_0_32px_rgba(129,140,248,0.70)]`}
      >
        <svg
          viewBox="0 0 100 100"
          className="h-[84%] w-[84%] transition-transform duration-300 group-hover:scale-[1.03]"
        >
          {/* Background ring */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(30,64,175,0.6)"
            strokeWidth="8"
          />

          {/* Value ring */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeLinecap="round"
            strokeWidth="8"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-500 ease-out"
            style={{
              filter:
                "drop-shadow(0 0 10px rgba(168,85,247,0.75)) drop-shadow(0 0 18px rgba(56,189,248,0.55))",
            }}
            transform="rotate(-90 50 50)"
          />

          {/* Tiny inner glow pulse on hover */}
          <circle
            cx="50"
            cy="50"
            r={radius - 10}
            fill="url(#innerGlow)"
            className="opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          />

          <defs>
            <radialGradient id="innerGlow">
              <stop offset="0%" stopColor="rgba(15,23,42,0.2)" />
              <stop offset="60%" stopColor="rgba(15,23,42,0.9)" />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>
        </svg>

        {/* Numeric value in the center */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-lg sm:text-xl font-semibold text-slate-50">
            {Math.round(clamped)}
          </span>
        </div>
      </div>
    </div>
  );
}
