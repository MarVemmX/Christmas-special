"use client";

import React from "react";
import { motion } from "framer-motion";

interface ChristmasLoaderProps {
  /** 0 to 100 download completion percentage */
  percent?: number;
  /** Currently downloading month name or status */
  statusLabel?: string;
  /** Accent hex color for inline story buffering state */
  accentColor?: string;
  /** Fullscreen gate before tree opens vs inline safety loader inside a story card */
  mode?: "fullscreen" | "inline";
}

function getFestiveStageCopy(percent: number, statusLabel?: string): string {
  if (percent < 28) {
    return "Stringing the Christmas lights...";
  }
  if (percent < 62) {
    return statusLabel && statusLabel !== "Ready"
      ? `Tucking ${statusLabel} under the tree...`
      : "Dusting snow across the boughs...";
  }
  if (percent < 95) {
    return "Wrapping your 2026 memories...";
  }
  return "Almost ready to unwrap...";
}

export default function ChristmasLoader({
  percent = 0,
  statusLabel,
  accentColor = "#34d399",
  mode = "fullscreen",
}: ChristmasLoaderProps) {
  const clampedPercent = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (clampedPercent / 100) * circumference;

  if (mode === "inline") {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-6 text-center">
        <div className="relative flex h-20 w-20 items-center justify-center">
          {/* Spinning frosted halo */}
          <motion.svg
            viewBox="0 0 80 80"
            className="absolute inset-0 h-full w-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "linear" }}
          >
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.5"
            />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke={accentColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="64 160"
            />
          </motion.svg>

          {/* Mini glowing pine tree + pulsing star */}
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="h-11 w-11"
            aria-hidden="true"
          >
            <motion.path
              d="M32 8 L34 14 L40 16 L34 18 L32 24 L30 18 L24 16 L30 14 Z"
              fill="#fef3c7"
              animate={{ opacity: [0.7, 1, 0.7], scale: [0.92, 1.08, 0.92] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "32px 16px" }}
            />
            <path
              d="M32 20 L46 38 Q32 41 18 38 Z"
              fill="rgba(16, 185, 129, 0.26)"
              stroke="rgba(167, 243, 208, 0.55)"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M32 30 L50 51 Q32 55 14 51 Z"
              fill="rgba(5, 150, 105, 0.28)"
              stroke="rgba(110, 231, 183, 0.45)"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <span className="text-[10px] font-medium uppercase tracking-[0.24em] text-white/65">
          Unwrapping moment...
        </span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex min-h-[100dvh] w-full items-center justify-center bg-[#0d0d0d]/95 px-5 backdrop-blur-2xl"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="flex w-full max-w-[360px] flex-col items-center rounded-3xl border border-white/15 bg-white/[0.05] px-7 py-9 text-center shadow-glass backdrop-blur-xl"
      >
        {/* Circular Progress Ring + Animated Glowing Evergreen Tree */}
        <div className="relative flex h-32 w-32 items-center justify-center">
          {/* Outer radial progress SVG */}
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <defs>
              <linearGradient
                id="loaderRingGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="55%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#fda4af" />
              </linearGradient>
            </defs>

            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="rgba(255, 255, 255, 0.1)"
              strokeWidth="2.5"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="url(#loaderRingGrad)"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>

          {/* Animated Miniature Evergreen Tree with Twinkling Lights */}
          <svg
            viewBox="0 0 100 100"
            fill="none"
            className="h-24 w-24 drop-shadow-[0_0_18px_rgba(52,211,153,0.22)]"
            aria-hidden="true"
          >
            {/* Pulsing North Star */}
            <motion.circle
              cx="50"
              cy="20"
              r="11"
              fill="rgba(253, 230, 138, 0.25)"
              animate={{ opacity: [0.4, 0.95, 0.4], scale: [0.88, 1.15, 0.88] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "50px 20px" }}
            />
            <motion.path
              d="M50 11 L52.2 17.8 L59 20 L52.2 22.2 L50 29 L47.8 22.2 L41 20 L47.8 17.8 Z"
              fill="#fef3c7"
              animate={{ opacity: [0.8, 1, 0.8], scale: [0.94, 1.06, 0.94] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "50px 20px" }}
            />

            {/* Cedar Trunk */}
            <rect
              x="46"
              y="77"
              width="8"
              height="9"
              rx="2"
              fill="rgba(180, 83, 9, 0.35)"
              stroke="rgba(253, 230, 138, 0.25)"
              strokeWidth="0.9"
            />

            {/* Bottom Pine Tier */}
            <path
              d="M50 48 L78 77 Q50 81 22 77 Z"
              fill="rgba(6, 95, 70, 0.36)"
              stroke="rgba(110, 231, 183, 0.42)"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            {/* Middle Pine Tier */}
            <path
              d="M50 36 L71 62 Q50 66 29 62 Z"
              fill="rgba(5, 150, 105, 0.32)"
              stroke="rgba(167, 243, 208, 0.45)"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            {/* Top Pine Tier */}
            <path
              d="M50 26 L64 47 Q50 50 36 47 Z"
              fill="rgba(16, 185, 129, 0.3)"
              stroke="rgba(209, 250, 229, 0.52)"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />

            {/* Twinkling Fairy Lights on the Tree */}
            {[
              { cx: 50, cy: 41, color: "#7dd3fc", delay: 0 },
              { cx: 41, cy: 55, color: "#fda4af", delay: 0.35 },
              { cx: 58, cy: 57, color: "#fde68a", delay: 0.7 },
              { cx: 34, cy: 71, color: "#6ee7b7", delay: 1.05 },
              { cx: 51, cy: 69, color: "#c4b5fd", delay: 0.5 },
              { cx: 65, cy: 72, color: "#fca5a5", delay: 0.9 },
            ].map((light, idx) => (
              <motion.circle
                key={idx}
                cx={light.cx}
                cy={light.cy}
                r="2.3"
                fill={light.color}
                animate={{
                  opacity: [0.3, 1, 0.3],
                  scale: [0.85, 1.25, 0.85],
                }}
                transition={{
                  duration: 1.6,
                  delay: light.delay,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                style={{ transformOrigin: `${light.cx}px ${light.cy}px` }}
              />
            ))}
          </svg>
        </div>

        <p className="mt-5 text-[10px] font-medium uppercase tracking-[0.25em] text-emerald-200/80">
          Preparing Memories • {clampedPercent}%
        </p>

        <h2 className="mt-2 text-lg font-light tracking-wide text-white">
          {getFestiveStageCopy(clampedPercent, statusLabel)}
        </h2>

        {/* Sleek Linear Progress Bar */}
        <div
          className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clampedPercent}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-200 via-emerald-300 to-rose-300 transition-[width] duration-300 ease-out"
            style={{ width: `${Math.max(clampedPercent, 6)}%` }}
          />
        </div>

        <p className="mt-3 text-[11px] font-light text-white/50">
          Pre-loading photos &amp; videos for instant playback
        </p>
      </motion.div>
    </motion.div>
  );
}
