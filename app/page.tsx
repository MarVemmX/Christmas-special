"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Gift, Volume2, VolumeX } from "lucide-react";
import Snowfall from "@/components/Snowfall";
import InteractiveTree from "@/components/InteractiveTree";
import WrappedStory from "@/components/WrappedStory";
import ChristmasFinale from "@/components/ChristmasFinale";
import ChristmasLoader from "@/components/ChristmasLoader";
import { MEMORIES_2026 } from "@/data/memories";
import { useMediaPreloader } from "@/lib/mediaPreloader";

type ActiveStage = "tree" | "story" | "finale";
type ActiveTrack = "christmas" | "blade";

const VISITED_STORAGE_KEY = "christmas-wrapped-2026:visited-months";
const CHRISTMAS_WAV_PATH = "/music/christmas-theme.wav";
const BLADE_TRACK_PATH = "/music/the-blade.mp3";
const TARGET_AUDIO_VOLUME = 0.35;

export default function HomePage() {
  // Pre-downloads opening slides across all 12 months first, then sweeps remaining slides in background
  const preload = useMediaPreloader(MEMORIES_2026);

  const [isUnwrapped, setIsUnwrapped] = useState<boolean>(false);
  const [stage, setStage] = useState<ActiveStage>("tree");
  const [activeMonthIndex, setActiveMonthIndex] = useState<number>(0);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [visitedIds, setVisitedIds] = useState<string[]>([]);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const christmasAudioRef = useRef<HTMLAudioElement | null>(null);
  const bladeAudioRef = useRef<HTMLAudioElement | null>(null);
  const currentTrackRef = useRef<ActiveTrack>("christmas");
  const crossfadeTimerRef = useRef<number | null>(null);

  // Determine which background track should be playing right now:
  // - Tree, Jan-Mar (indices 0..2), December (index 11), and Christmas Finale -> Christmas tune
  // - April through November (indices 3..10) -> "The Blade"
  const desiredTrack: ActiveTrack =
    stage === "story" && activeMonthIndex >= 3 && activeMonthIndex <= 10
      ? "blade"
      : "christmas";

  // Restore visited ornaments progress from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(VISITED_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const validIds = parsed.filter(
          (item): item is string =>
            typeof item === "string" &&
            MEMORIES_2026.some((m) => m.id === item)
        );
        setVisitedIds(validIds);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  // Cleanup audio elements and timers on unmount
  useEffect(() => {
    return () => {
      if (crossfadeTimerRef.current !== null) {
        window.clearInterval(crossfadeTimerRef.current);
      }
      christmasAudioRef.current?.pause();
      bladeAudioRef.current?.pause();
    };
  }, []);

  /**
   * Smoothly crossfades between the Christmas tune and "The Blade" over ~850ms.
   */
  const crossfadeToTrack = useCallback(
    (target: ActiveTrack) => {
      const christmasEl = christmasAudioRef.current;
      const bladeEl = bladeAudioRef.current;
      if (!christmasEl || !bladeEl) return;

      currentTrackRef.current = target;

      const incoming = target === "blade" ? bladeEl : christmasEl;
      const outgoing = target === "blade" ? christmasEl : bladeEl;

      incoming.muted = isMuted;
      outgoing.muted = isMuted;

      if (incoming.paused) {
        incoming.play().catch(() => { });
      }

      if (crossfadeTimerRef.current !== null) {
        window.clearInterval(crossfadeTimerRef.current);
      }

      const STEPS = 16;
      const STEP_MS = 52;
      const startInVol = incoming.volume;
      const startOutVol = outgoing.volume;
      let tick = 0;

      crossfadeTimerRef.current = window.setInterval(() => {
        tick += 1;
        const ratio = Math.min(tick / STEPS, 1);

        incoming.volume =
          startInVol + (TARGET_AUDIO_VOLUME - startInVol) * ratio;
        outgoing.volume = Math.max(0, startOutVol * (1 - ratio));

        if (ratio >= 1) {
          if (crossfadeTimerRef.current !== null) {
            window.clearInterval(crossfadeTimerRef.current);
            crossfadeTimerRef.current = null;
          }
          outgoing.pause();
        }
      }, STEP_MS);
    },
    [isMuted]
  );

  // Automatically trigger audio crossfade whenever stage/month crosses April or December
  useEffect(() => {
    if (!isUnwrapped) return;
    if (desiredTrack !== currentTrackRef.current) {
      crossfadeToTrack(desiredTrack);
    }
  }, [crossfadeToTrack, desiredTrack, isUnwrapped]);

  const markMonthVisited = useCallback((monthId: string) => {
    setVisitedIds((prev) => {
      if (prev.includes(monthId)) return prev;
      const updated = [...prev, monthId];
      try {
        window.localStorage.setItem(
          VISITED_STORAGE_KEY,
          JSON.stringify(updated)
        );
      } catch {
        // Ignore storage write errors
      }
      return updated;
    });
  }, []);

  /**
   * Unwraps the splash gate, starts the Christmas tune, and unlocks "The Blade"
   * on the same user tap so iOS Safari & Android Chrome permit hands-free crossfading
   * when March auto-advances into April!
   */
  const handleUnwrap = () => {
    setIsUnwrapped(true);

    try {
      if (!christmasAudioRef.current) {
        const christmas = new Audio(CHRISTMAS_WAV_PATH);
        christmas.loop = true;
        christmas.preload = "auto";
        christmas.volume = 0;
        christmasAudioRef.current = christmas;
      }

      if (!bladeAudioRef.current) {
        const blade = new Audio(BLADE_TRACK_PATH);
        blade.loop = true;
        blade.preload = "auto";
        blade.volume = 0;
        bladeAudioRef.current = blade;
      }

      const christmas = christmasAudioRef.current;
      const blade = bladeAudioRef.current;

      christmas.muted = isMuted;
      blade.muted = isMuted;

      // Unlock "The Blade" audio element during this user gesture for mobile browsers
      blade.volume = 0;
      const unlockBlade = blade.play();
      if (unlockBlade !== undefined) {
        unlockBlade
          .then(() => {
            if (currentTrackRef.current !== "blade") {
              blade.pause();
              blade.currentTime = 0;
            }
          })
          .catch(() => { });
      }

      // Fade in the Christmas tune to 0.35
      currentTrackRef.current = "christmas";
      const playChristmas = christmas.play();
      if (playChristmas !== undefined) {
        playChristmas
          .then(() => {
            if (crossfadeTimerRef.current !== null) {
              window.clearInterval(crossfadeTimerRef.current);
            }

            let vol = 0;
            const step = TARGET_AUDIO_VOLUME / 20;
            crossfadeTimerRef.current = window.setInterval(() => {
              vol = Math.min(vol + step, TARGET_AUDIO_VOLUME);
              christmas.volume = vol;
              if (vol >= TARGET_AUDIO_VOLUME && crossfadeTimerRef.current !== null) {
                window.clearInterval(crossfadeTimerRef.current);
                crossfadeTimerRef.current = null;
              }
            }, 60);
          })
          .catch(() => { });
      }
    } catch {
      // Never block UI unwrapping on audio errors
    }
  };

  const handleToggleMute = () => {
    setIsMuted((prevMuted) => {
      const nextMuted = !prevMuted;
      const christmas = christmasAudioRef.current;
      const blade = bladeAudioRef.current;

      if (christmas) {
        christmas.muted = nextMuted;
      }
      if (blade) {
        blade.muted = nextMuted;
      }

      const activeEl =
        currentTrackRef.current === "blade" ? blade : christmas;
      if (!nextMuted && activeEl && activeEl.paused) {
        activeEl.volume = TARGET_AUDIO_VOLUME;
        activeEl.play().catch(() => { });
      }

      return nextMuted;
    });
  };

  const handleSelectMonth = useCallback(
    (monthIndex: number) => {
      const targetMonth = MEMORIES_2026[monthIndex];
      if (!targetMonth) return;

      markMonthVisited(targetMonth.id);
      setActiveMonthIndex(monthIndex);
      setActiveSlideIndex(0);
      setStage("story");
    },
    [markMonthVisited]
  );

  const handleStoryNavigate = useCallback(
    (nextMonthIndex: number, nextSlideIndex: number) => {
      const targetMonth = MEMORIES_2026[nextMonthIndex];
      if (!targetMonth) return;

      markMonthVisited(targetMonth.id);
      setActiveMonthIndex(nextMonthIndex);
      setActiveSlideIndex(nextSlideIndex);
    },
    [markMonthVisited]
  );

  const handleCloseStory = useCallback(() => {
    setStage("tree");
  }, []);

  const handleCompleteYear = useCallback(() => {
    setStage("finale");
  }, []);

  // Compute dynamic ambient radial glow colors matching the active stage/month
  const activeMonth = MEMORIES_2026[activeMonthIndex];
  const primaryGlow =
    stage === "story"
      ? activeMonth.accentColor
      : stage === "finale"
        ? "#fbbf24"
        : "#34d399";
  const secondaryGlow =
    stage === "story"
      ? activeMonth.secondaryAccent
      : stage === "finale"
        ? "#fb7185"
        : "#fde68a";

  const showPreloadGate = isUnwrapped && !preload.isBootReady;

  return (
    <main className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#141414] text-white">
      {/* Dynamic Ambient Radial Glow Backdrop */}
      <motion.div
        aria-hidden="true"
        animate={{
          background: `
            radial-gradient(circle at 50% 18%, ${primaryGlow}24 0%, transparent 56%),
            radial-gradient(circle at 80% 82%, ${secondaryGlow}1c 0%, transparent 55%),
            radial-gradient(circle at 18% 76%, ${primaryGlow}14 0%, transparent 50%)
          `,
        }}
        transition={{ duration: 0.9, ease: "easeInOut" }}
        className="pointer-events-none fixed inset-0 z-0"
      />

      {/* Performant Falling Snow Particle Layer */}
      <Snowfall variant={stage === "finale" ? "celebratory" : "ambient"} />

      {/* Intro Audio Gate (Splash Overlay) */}
      <AnimatePresence>
        {!isUnwrapped && (
          <motion.div
            key="splash-gate"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex min-h-[100dvh] w-full items-center justify-center bg-[#0d0d0d]/95 px-5 backdrop-blur-2xl"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full max-w-[380px] flex-col items-center rounded-3xl border border-white/15 bg-white/[0.05] px-7 py-10 text-center shadow-glass backdrop-blur-xl"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/25 bg-amber-200/10 text-amber-200 shadow-[0_0_30px_rgba(253,230,138,0.2)]">
                <Gift className="h-6 w-6 stroke-[1.5]" />
              </div>

              <p className="mt-6 text-[10px] font-medium uppercase tracking-[0.25em] text-amber-200/75">
                For Kelly ❤️• Christmas 2026
              </p>

              <h1 className="mt-2.5 text-2xl font-light leading-snug tracking-wide text-white">
                Your 2026 Wrapped from my lens
              </h1>

              <p className="mt-3 text-xs font-light leading-relaxed text-white/70">
                A likkle something for you. A trip down memory lane
              </p>
              <p className="mt-1.5 text-[11px] font-light text-amber-200/80">
                PS: It has audio so turn up your volume.
              </p>

              <motion.button
                type="button"
                onClick={handleUnwrap}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                className="mt-8 inline-flex min-h-[50px] w-full items-center justify-center rounded-2xl border border-white/25 bg-white/[0.1] px-6 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-white shadow-[0_0_28px_rgba(255,255,255,0.12)] backdrop-blur-xl transition hover:border-white/40 hover:bg-white/[0.16]"
              >
                Tap to Unwrap
              </motion.button>

              <p className="mt-4 text-[10px] uppercase tracking-[0.2em] text-white/35">
                {preload.isBootReady
                  ? "Memories readyyyy"
                  : `Wrapping memories • ${preload.percent}%`}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Christmas Loading Animation Gate (shown if media is still finishing initial download) */}
      <AnimatePresence>
        {showPreloadGate && (
          <ChristmasLoader
            key="christmas-preload-gate"
            mode="fullscreen"
            percent={preload.percent}
            statusLabel={preload.currentMonthLabel}
          />
        )}
      </AnimatePresence>

      {/* Main Experience Stages */}
      <AnimatePresence mode="wait">
        {isUnwrapped && preload.isBootReady && stage === "tree" && (
          <motion.div
            key="tree-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <InteractiveTree
              months={MEMORIES_2026}
              visitedIds={visitedIds}
              onSelectMonth={handleSelectMonth}
              onOpenFinale={() => setStage("finale")}
            />
          </motion.div>
        )}

        {isUnwrapped && preload.isBootReady && stage === "finale" && (
          <motion.div
            key="finale-stage"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <ChristmasFinale
              months={MEMORIES_2026}
              onBackToTree={() => setStage("tree")}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wrapped Slideshow Modal / Full-Screen Mobile Story Viewer */}
      <AnimatePresence>
        {isUnwrapped && preload.isBootReady && stage === "story" && (
          <WrappedStory
            key="story-stage"
            months={MEMORIES_2026}
            monthIndex={activeMonthIndex}
            slideIndex={activeSlideIndex}
            onNavigate={handleStoryNavigate}
            onClose={handleCloseStory}
            onCompleteYear={handleCompleteYear}
          />
        )}
      </AnimatePresence>

      {/* Persistent Floating Mute / Unmute Toggle Button (>= 44px touch target) */}
      {isUnwrapped && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          onClick={handleToggleMute}
          aria-label={isMuted ? "Unmute background music" : "Mute background music"}
          className="fixed bottom-5 right-5 z-50 flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-[#141414]/80 text-white/85 shadow-lg backdrop-blur-xl transition hover:border-white/35 hover:bg-white/[0.12] active:scale-95"
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4 text-white/60" />
          ) : (
            <Volume2 className="h-4 w-4 text-amber-200" />
          )}
        </motion.button>
      )}
    </main>
  );
}
