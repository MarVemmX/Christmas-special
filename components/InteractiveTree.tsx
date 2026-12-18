"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MonthMemory } from "@/data/memories";

const TAP_TUTORIAL_STORAGE_KEY = "christmas-wrapped-2026:tap-tutorial-v2";
// 2 full turns tapping April (index 3) -> January (index 0) -> April (index 3) -> January (index 0)
const TUTORIAL_TARGET_SEQUENCE = [3, 0, 3, 0] as const;

interface InteractiveTreeProps {
  months: MonthMemory[];
  visitedIds: string[];
  onSelectMonth: (monthIndex: number) => void;
  onOpenFinale: () => void;
}

export default function InteractiveTree({
  months,
  visitedIds,
  onSelectMonth,
  onOpenFinale,
}: InteractiveTreeProps) {
  const visitedSet = new Set(visitedIds);
  const visitedCount = visitedSet.size;

  const [tutorialActive, setTutorialActive] = useState<boolean>(false);
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);
  const tutorialSessionCheckedRef = React.useRef<boolean>(false);

  // Check once per page load whether this browser has ever seen the tap tutorial
  useEffect(() => {
    if (tutorialSessionCheckedRef.current) return;
    tutorialSessionCheckedRef.current = true;

    try {
      const alreadyShown = window.localStorage.getItem(
        TAP_TUTORIAL_STORAGE_KEY
      );
      if (alreadyShown !== "true") {
        window.localStorage.setItem(TAP_TUTORIAL_STORAGE_KEY, "true");
        setTutorialActive(true);
      }
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
  }, []);

  // Run 2 full turns of gliding between & tapping April -> January -> April -> January
  useEffect(() => {
    if (!tutorialActive) return;

    const timers: number[] = [
      window.setTimeout(() => setTutorialStep(0), 350),   // Turn 1: Tap APR
      window.setTimeout(() => setTutorialStep(1), 1750),  // Turn 1: Glide up & tap JAN
      window.setTimeout(() => setTutorialStep(2), 3150),  // Turn 2: Glide down & tap APR
      window.setTimeout(() => setTutorialStep(3), 4550),  // Turn 2: Glide up & tap JAN
      window.setTimeout(() => {
        setTutorialStep(null);
        setTutorialActive(false);
      }, 5950),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [tutorialActive]);

  const handleOrnamentClick = (monthIndex: number) => {
    if (tutorialActive) {
      setTutorialStep(null);
      setTutorialActive(false);
    }
    onSelectMonth(monthIndex);
  };

  const activeTutorialMonthIndex =
    tutorialActive && tutorialStep !== null
      ? TUTORIAL_TARGET_SEQUENCE[tutorialStep]
      : null;
  const activeTutorialMonth =
    activeTutorialMonthIndex !== null
      ? months[activeTutorialMonthIndex]
      : null;

  return (
    <div className="relative z-20 flex min-h-[100dvh] w-full flex-col items-center justify-center px-4 py-6 sm:py-8">
      {/* Desktop / Mobile Unified Glass Card Frame */}
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        className="relative flex w-full max-w-[430px] flex-col items-center justify-between rounded-3xl border border-white/[0.12] bg-white/[0.03] px-4 py-6 shadow-glass backdrop-blur-xl sm:h-[88dvh] sm:max-h-[860px] sm:px-6 sm:py-7"
      >
        {/* Top Header */}
        <div className="flex w-full flex-col items-center text-center">
          <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-white/55">
            2026 Year in Review
          </span>
          <h1 className="mt-1.5 text-xl font-light tracking-wide text-white/95 sm:text-2xl">
            Your 2026, Unwrapped
          </h1>
          <p className="mt-1 text-xs font-light tracking-wide text-white/55">
            Tap any month to take a look back.
          </p>
        </div>

        {/* Aspect-Ratio-Locked Tree + 12 Ornaments Container */}
        <div className="relative my-2 aspect-[3/4] w-full max-w-[380px] select-none sm:my-auto sm:max-w-[400px]">
          {/* Minimalist Frosted Evergreen SVG Christmas Tree */}
          <svg
            viewBox="0 0 300 400"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full drop-shadow-[0_14px_38px_rgba(16,185,129,0.12)]"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="starAura" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#fde68a" stopOpacity="0.68" />
                <stop offset="45%" stopColor="#fef3c7" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
              </radialGradient>

              {/* Subtle emerald-pine ambient core glow */}
              <radialGradient id="treeCoreGlow" cx="50%" cy="54%" r="52%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
                <stop offset="55%" stopColor="#065f46" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>

              {/* Frosted evergreen gradients (snow-kissed tips -> deep translucent pine) */}
              <linearGradient
                id="tierPine1"
                x1="150"
                y1="50"
                x2="150"
                y2="152"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#a7f3d0" stopOpacity="0.26" />
                <stop offset="38%" stopColor="#10b981" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#064e3b" stopOpacity="0.28" />
              </linearGradient>

              <linearGradient
                id="tierPine2"
                x1="150"
                y1="106"
                x2="150"
                y2="228"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.23" />
                <stop offset="42%" stopColor="#059669" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#064e3b" stopOpacity="0.3" />
              </linearGradient>

              <linearGradient
                id="tierPine3"
                x1="150"
                y1="170"
                x2="150"
                y2="302"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.2" />
                <stop offset="45%" stopColor="#047857" stopOpacity="0.23" />
                <stop offset="100%" stopColor="#022c22" stopOpacity="0.34" />
              </linearGradient>

              <linearGradient
                id="tierPine4"
                x1="150"
                y1="236"
                x2="150"
                y2="360"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.19" />
                <stop offset="48%" stopColor="#065f46" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#022c22" stopOpacity="0.38" />
              </linearGradient>

              {/* Frosted sage-emerald rim outline */}
              <linearGradient
                id="pineEdgeStroke"
                x1="150"
                y1="50"
                x2="150"
                y2="360"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#d1fae5" stopOpacity="0.48" />
                <stop offset="50%" stopColor="#6ee7b7" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0.25" />
              </linearGradient>

              {/* Subtle warm cedar frosted trunk */}
              <linearGradient
                id="trunkFill"
                x1="150"
                y1="352"
                x2="150"
                y2="386"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#b45309" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#451a03" stopOpacity="0.32" />
              </linearGradient>
            </defs>

            {/* Ambient evergreen center glow */}
            <ellipse cx="150" cy="214" rx="128" ry="158" fill="url(#treeCoreGlow)" />

            {/* Ground frosted pine reflection */}
            <ellipse
              cx="150"
              cy="386"
              rx="80"
              ry="7"
              fill="rgba(52, 211, 153, 0.07)"
            />

            {/* Minimalist warm frosted cedar trunk */}
            <rect
              x="136"
              y="352"
              width="28"
              height="32"
              rx="5"
              fill="url(#trunkFill)"
              stroke="rgba(253, 230, 138, 0.2)"
              strokeWidth="1"
            />

            {/* Tier 4 — Bottom evergreen bough with subtle scalloped pine hemline */}
            <path
              d="M150 236 L276 348 Q234 358 192 351 Q150 362 108 351 Q66 358 24 348 Z"
              fill="url(#tierPine4)"
              stroke="url(#pineEdgeStroke)"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            <path
              d="M78 326 Q114 334 150 327 Q186 334 222 326"
              stroke="rgba(167, 243, 208, 0.14)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Tier 3 — Lower-mid evergreen bough */}
            <path
              d="M150 170 L256 290 Q218 299 184 293 Q150 303 116 293 Q82 299 44 290 Z"
              fill="url(#tierPine3)"
              stroke="url(#pineEdgeStroke)"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            <path
              d="M94 266 Q122 273 150 267 Q178 273 206 266"
              stroke="rgba(167, 243, 208, 0.15)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Tier 2 — Upper-mid evergreen bough */}
            <path
              d="M150 106 L234 216 Q204 225 176 219 Q150 228 124 219 Q96 225 66 216 Z"
              fill="url(#tierPine2)"
              stroke="url(#pineEdgeStroke)"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            <path
              d="M108 194 Q129 200 150 195 Q171 200 192 194"
              stroke="rgba(209, 250, 229, 0.16)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Tier 1 — Crown evergreen bough */}
            <path
              d="M150 50 L210 142 Q188 150 168 145 Q150 153 132 145 Q112 150 90 142 Z"
              fill="url(#tierPine1)"
              stroke="url(#pineEdgeStroke)"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M120 122 Q135 127 150 123 Q165 127 180 122"
              stroke="rgba(236, 253, 245, 0.18)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Delicate warm-gold & frost garland strands */}
            <path
              d="M150 92 Q128 118 111 136 Q152 152 189 140 Q168 170 147 184 Q112 198 90 208 Q152 224 210 212 Q170 238 126 252 Q156 266 183 260 Q120 282 69 288 Q150 310 234 300 Q174 322 114 332 Q150 342 186 336"
              stroke="rgba(253, 230, 138, 0.18)"
              strokeWidth="0.95"
              strokeDasharray="2.5 4.5"
              strokeLinecap="round"
            />

            {/* Softly pulsing North Star */}
            <motion.circle
              cx="150"
              cy="34"
              r="24"
              fill="url(#starAura)"
              animate={{ opacity: [0.55, 1, 0.55], scale: [0.94, 1.08, 0.94] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "150px 34px" }}
            />
            <motion.path
              d="M150 17 L153.5 29.5 L166 33 L153.5 36.5 L150 49 L146.5 36.5 L134 33 L146.5 29.5 Z"
              fill="#fef3c7"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="0.75"
              animate={{ opacity: [0.85, 1, 0.85], scale: [0.96, 1.05, 0.96] }}
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              style={{ transformOrigin: "150px 33px" }}
            />
          </svg>

          {/* 12 Frosted Glassmorphic Circular Month Ornaments */}
          {months.map((month) => {
            const isVisited = visitedSet.has(month.id);
            const isTutorialTarget =
              activeTutorialMonthIndex === month.index && tutorialStep !== null;
            const pressDelaySec = tutorialStep === 0 ? 0.22 : 0.38;

            return (
              <div
                key={month.id}
                style={{
                  left: `${month.coordinates.x}%`,
                  top: `${month.coordinates.y}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 ${
                  isTutorialTarget ? "z-30" : "z-10"
                }`}
              >
                <motion.button
                  key={
                    isTutorialTarget
                      ? `${month.id}-tap-${tutorialStep}`
                      : month.id
                  }
                  type="button"
                  onClick={() => handleOrnamentClick(month.index)}
                  aria-label={`Open ${month.monthName} 2026 memories${
                    isVisited ? " (viewed)" : ""
                  }`}
                  animate={
                    isTutorialTarget
                      ? {
                          scale: [1, 0.89, 1.09, 1],
                        }
                      : {
                          y: [0, -4, 0],
                        }
                  }
                  transition={
                    isTutorialTarget
                      ? {
                          duration: 0.75,
                          delay: pressDelaySec,
                          times: [0, 0.32, 0.68, 1],
                          ease: "easeInOut",
                        }
                      : {
                          duration: month.floatDuration,
                          delay: month.floatDelay,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }
                  }
                  whileHover={{ scale: 1.18 }}
                  whileTap={{ scale: 0.94 }}
                  style={{
                    borderColor: isVisited
                      ? month.accentColor
                      : `${month.accentColor}66`,
                    boxShadow: isVisited
                      ? `0 0 22px ${month.accentColor}66, inset 0 0 12px ${month.accentColor}38`
                      : `0 6px 18px rgba(0, 0, 0, 0.5), 0 0 12px ${month.accentColor}26`,
                  }}
                  className="group relative flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border bg-[#141414]/55 backdrop-blur-xl transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:h-12 sm:w-12"
                >
                  {/* Soft pulsing border halo */}
                  <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      border: `1px solid ${month.accentColor}`,
                    }}
                    animate={{
                      opacity: isVisited ? [0.45, 0.95, 0.45] : [0.18, 0.5, 0.18],
                      scale: [1, 1.1, 1],
                    }}
                    transition={{
                      duration: 2.8,
                      delay: month.floatDelay,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />

                  {/* Ornament cap hook */}
                  <span
                    aria-hidden="true"
                    style={{
                      backgroundColor: isVisited
                        ? month.accentColor
                        : "rgba(255,255,255,0.38)",
                    }}
                    className="pointer-events-none absolute -top-1 h-1.5 w-2 rounded-t-sm transition-colors duration-300"
                  />

                  {/* Month 3-letter label */}
                  <span
                    style={{
                      color: isVisited ? "#ffffff" : "rgba(255,255,255,0.92)",
                      textShadow: isVisited
                        ? `0 0 10px ${month.accentColor}`
                        : "none",
                    }}
                    className="text-[10px] font-medium tracking-[0.16em] transition-colors"
                  >
                    {month.shortLabel}
                  </span>
                </motion.button>

                {/* Expanding Touch Ripple Ring synced with finger press on APR / JAN */}
                <AnimatePresence>
                  {isTutorialTarget && (
                    <motion.span
                      key={`ripple-${tutorialStep}`}
                      aria-hidden="true"
                      style={{
                        borderColor: month.accentColor,
                        boxShadow: `0 0 20px ${month.accentColor}99`,
                      }}
                      className="pointer-events-none absolute inset-0 z-30 rounded-full border-2"
                      initial={{ scale: 0.85, opacity: 0 }}
                      animate={{
                        scale: [0.88, 1.05, 2.05],
                        opacity: [0, 0.95, 0],
                      }}
                      exit={{ opacity: 0 }}
                      transition={{
                        duration: 0.85,
                        delay: pressDelaySec,
                        times: [0, 0.22, 1],
                        ease: "easeOut",
                      }}
                    />
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {/* One-time Gliding Finger Tutorial (glides APR -> JAN -> APR -> JAN across the tree) */}
          <AnimatePresence>
            {activeTutorialMonth && tutorialStep !== null && (
              <motion.div
                key="gliding-tutorial-hand"
                aria-hidden="true"
                initial={{
                  opacity: 0,
                  left: `${activeTutorialMonth.coordinates.x}%`,
                  top: `${activeTutorialMonth.coordinates.y}%`,
                }}
                animate={{
                  opacity: 1,
                  left: `${activeTutorialMonth.coordinates.x}%`,
                  top: `${activeTutorialMonth.coordinates.y}%`,
                }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{
                  left: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                  top: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                  opacity: { duration: 0.25 },
                }}
                className="pointer-events-none absolute z-40"
              >
                <motion.div
                  key={`tap-press-${tutorialStep}`}
                  initial={{ x: 10, y: 12, scale: 1.05 }}
                  animate={{
                    x: [10, 1, 8],
                    y: [12, 2, 10],
                    scale: [1.05, 0.84, 1.04],
                  }}
                  transition={{
                    duration: 0.72,
                    delay: tutorialStep === 0 ? 0.2 : 0.36,
                    times: [0, 0.38, 1],
                    ease: "easeInOut",
                  }}
                  className="-ml-1 -mt-0.5"
                >
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 32 32"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="-rotate-12 drop-shadow-[0_8px_16px_rgba(0,0,0,0.8)]"
                  >
                    <path
                      d="M13.5 3.5C12.12 3.5 11 4.62 11 6V16.2L8.7 14.35C7.64 13.5 6.08 13.62 5.18 14.64C4.36 15.56 4.4 16.96 5.27 17.83L11.62 24.18C12.95 25.51 14.75 26.25 16.63 26.25H19.5C22.81 26.25 25.5 23.56 25.5 20.25V13.75C25.5 12.51 24.49 11.5 23.25 11.5C22.84 11.5 22.46 11.61 22.13 11.8C21.89 10.77 20.97 10 19.88 10C19.43 10 19.01 10.13 18.66 10.36C18.31 9.56 17.52 9 16.6 9C16.39 9 16.19 9.03 16 9.08V6C16 4.62 14.88 3.5 13.5 3.5Z"
                      fill="rgba(255, 255, 255, 0.96)"
                      stroke="rgba(20, 20, 20, 0.88)"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                  </svg>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Progress & Christmas Card Shortcut */}
        <div className="flex w-full items-center justify-between gap-3 border-t border-white/10 pt-3.5 text-xs text-white/55">
          <span className="text-[10px] uppercase tracking-[0.15em]">
            {visitedCount} / {months.length} Unwrapped
          </span>

          <button
            type="button"
            onClick={onOpenFinale}
            className="inline-flex min-h-[44px] items-center rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-[11px] font-normal uppercase tracking-[0.14em] text-white/85 backdrop-blur-xl transition hover:border-white/30 hover:bg-white/[0.1]"
          >
            <span>Christmas Note</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
