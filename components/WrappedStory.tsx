"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, X } from "lucide-react";
import { getMediaKind, type MonthMemory } from "@/data/memories";
import {
  ensureAssetPreloaded,
  getCompressedImageFetchUrl,
  getPreloadedAsset,
  prioritizeMonthPreload,
  type PreloadedAsset,
} from "@/lib/mediaPreloader";
import ChristmasLoader from "@/components/ChristmasLoader";

export const SLIDE_DURATION = 4500;
export const NOTE_SLIDE_DURATION = 5400;

const HOLD_PAUSE_DELAY_MS = 200;
const TAP_MAX_DURATION_MS = 280;
const TAP_MAX_MOVEMENT_PX = 14;
const SWIPE_LOCK_DISTANCE_PX = 12;
const SWIPE_DISTANCE_THRESHOLD_PX = 48;
const SWIPE_FLICK_DISTANCE_PX = 30;
const SWIPE_FLICK_VELOCITY_PX_PER_MS = 0.35;

interface WrappedStoryProps {
  months: MonthMemory[];
  monthIndex: number;
  slideIndex: number;
  onNavigate: (nextMonthIndex: number, nextSlideIndex: number) => void;
  onClose: () => void;
  onCompleteYear: () => void;
}

export default function WrappedStory({
  months,
  monthIndex,
  slideIndex,
  onNavigate,
  onClose,
  onCompleteYear,
}: WrappedStoryProps) {
  const activeMonth = months[monthIndex];
  const photos = activeMonth.photos;
  const safeSlideIndex = Math.min(slideIndex, Math.max(photos.length - 1, 0));
  const activeItem = photos[safeSlideIndex];
  const mediaKind = getMediaKind(activeItem);
  const slideKey = `${activeMonth.id}-${activeItem.id}`;

  // Boost background preload priority for the active & next month
  useEffect(() => {
    prioritizeMonthPreload(monthIndex);
  }, [monthIndex]);

  // Synchronous lookup from in-memory preloader cache so preloaded assets paint on frame 0
  const cachedAsset =
    mediaKind === "note"
      ? ({ src: "", kind: "note", status: "ready" } as PreloadedAsset)
      : getPreloadedAsset(activeItem.src);
  const cachedPoster = activeItem.poster
    ? getPreloadedAsset(activeItem.poster)
    : undefined;

  const [resolvedAsset, setResolvedAsset] = useState<PreloadedAsset | undefined>(
    cachedAsset
  );
  // Keyed by `slideKey` so switching slides never needs a race-prone `useEffect` reset!
  const [readyVideoKey, setReadyVideoKey] = useState<string | null>(null);
  const [fallbackDirectSrcKey, setFallbackDirectSrcKey] = useState<
    string | null
  >(null);
  const [videoDurationMap, setVideoDurationMap] = useState<
    Record<string, number>
  >({});

  const [progress, setProgress] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [showPausePill, setShowPausePill] = useState<boolean>(false);
  const [dragOffsetX, setDragOffsetX] = useState<number>(0);
  const [monthTransitionDir, setMonthTransitionDir] = useState<-1 | 0 | 1>(0);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const isPausedRef = useRef<boolean>(false);
  isPausedRef.current = isPaused;

  const elapsedRef = useRef<number>(0);
  const lastTickRef = useRef<number | null>(null);

  const activePointerIdRef = useRef<number | null>(null);
  const pointerDownAtRef = useRef<number | null>(null);
  const pointerDownXRef = useRef<number | null>(null);
  const pointerDownYRef = useRef<number | null>(null);
  const isHorizontalSwipeRef = useRef<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);

  // Resolve asset if it wasn't finished preloading yet
  useEffect(() => {
    let cancelled = false;

    if (mediaKind === "note") {
      setResolvedAsset({ src: "", kind: "note", status: "ready" });
      return;
    }

    const immediate = getPreloadedAsset(activeItem.src);
    setResolvedAsset(immediate);

    if (!immediate || immediate.status === "pending") {
      ensureAssetPreloaded(activeItem.src, mediaKind).then((loaded) => {
        if (!cancelled) {
          setResolvedAsset(loaded);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [activeItem.src, mediaKind]);

  const effectiveAsset =
    mediaKind === "note"
      ? ({ src: "", kind: "note", status: "ready" } as PreloadedAsset)
      : resolvedAsset?.src === activeItem.src
      ? resolvedAsset
      : cachedAsset;

  const isAssetPending =
    mediaKind !== "note" &&
    (!effectiveAsset || effectiveAsset.status === "pending");
  const isAssetMissing =
    mediaKind !== "note" && effectiveAsset?.status === "missing";
  const isAssetReady =
    mediaKind === "note" || effectiveAsset?.status === "ready";

  const isCurrentVideoReady = readyVideoKey === slideKey;

  const isSlidePlaybackReady =
    mediaKind === "note" ||
    isAssetMissing ||
    (isAssetReady && (mediaKind === "image" || isCurrentVideoReady));

  const detectedVideoDur =
    videoDurationMap[slideKey] ?? effectiveAsset?.videoDurationMs;

  const effectiveDurationMs =
    activeItem.durationMs ??
    (mediaKind === "note"
      ? NOTE_SLIDE_DURATION
      : mediaKind === "video" && detectedVideoDur && detectedVideoDur > 0
      ? detectedVideoDur
      : SLIDE_DURATION);

  const startSilentVideoPlayback = useCallback(
    (el: HTMLVideoElement | null, keyForReady: string) => {
      if (!el) return;
      el.defaultMuted = true;
      el.muted = true;
      el.volume = 0;
      el.setAttribute("muted", "");
      el.setAttribute("playsinline", "");
      el.setAttribute("webkit-playsinline", "");

      if (el.readyState >= 2) {
        setReadyVideoKey(keyForReady);
      }

      if (!isPausedRef.current && el.paused) {
        const playPromise = el.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setReadyVideoKey(keyForReady);
            })
            .catch(() => {
              // Retry once muted state settles
              el.muted = true;
              el.play()
                .then(() => setReadyVideoKey(keyForReady))
                .catch(() => {});
            });
        }
      }
    },
    []
  );

  // Skip to next slide (or next month when current month finishes)
  const goNextSlide = useCallback(() => {
    setMonthTransitionDir(0);
    if (safeSlideIndex < photos.length - 1) {
      onNavigate(monthIndex, safeSlideIndex + 1);
      return;
    }

    if (monthIndex < months.length - 1) {
      setMonthTransitionDir(1);
      onNavigate(monthIndex + 1, 0);
      return;
    }

    onCompleteYear();
  }, [
    monthIndex,
    months.length,
    onCompleteYear,
    onNavigate,
    photos.length,
    safeSlideIndex,
  ]);

  // Skip back to previous slide (or previous month's last slide)
  const goPreviousSlide = useCallback(() => {
    setMonthTransitionDir(0);
    if (safeSlideIndex > 0) {
      onNavigate(monthIndex, safeSlideIndex - 1);
      return;
    }

    if (monthIndex > 0) {
      const prevMonth = months[monthIndex - 1];
      setMonthTransitionDir(-1);
      onNavigate(monthIndex - 1, Math.max(prevMonth.photos.length - 1, 0));
      return;
    }

    elapsedRef.current = 0;
    setProgress(0);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      startSilentVideoPlayback(videoRef.current, slideKey);
    }
  }, [monthIndex, months, onNavigate, safeSlideIndex, slideKey, startSilentVideoPlayback]);

  // Swipe left -> jump directly to the next month (first slide)
  const goNextMonth = useCallback(() => {
    if (monthIndex < months.length - 1) {
      setMonthTransitionDir(1);
      onNavigate(monthIndex + 1, 0);
      return;
    }

    onCompleteYear();
  }, [monthIndex, months.length, onCompleteYear, onNavigate]);

  // Swipe right -> jump directly to the previous month (first slide)
  const goPreviousMonth = useCallback(() => {
    if (monthIndex > 0) {
      setMonthTransitionDir(-1);
      onNavigate(monthIndex - 1, 0);
      return;
    }

    setMonthTransitionDir(0);
    onNavigate(0, 0);
    elapsedRef.current = 0;
    setProgress(0);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      startSilentVideoPlayback(videoRef.current, slideKey);
    }
  }, [monthIndex, onNavigate, slideKey, startSilentVideoPlayback]);

  // Reset elapsed progress whenever month or slide changes
  useEffect(() => {
    elapsedRef.current = 0;
    lastTickRef.current = null;
    setProgress(0);
    setDragOffsetX(0);
  }, [monthIndex, safeSlideIndex]);

  // Sync silent <video> playback with press-to-pause state
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || mediaKind !== "video" || !isAssetReady) {
      return;
    }

    videoEl.defaultMuted = true;
    videoEl.muted = true;
    videoEl.volume = 0;

    if (isPaused) {
      videoEl.pause();
    } else {
      startSilentVideoPlayback(videoEl, slideKey);
    }
  }, [isAssetReady, isPaused, mediaKind, slideKey, startSilentVideoPlayback]);

  // Smooth requestAnimationFrame progress ticker
  useEffect(() => {
    let rafId = 0;

    const step = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }

      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      if (!isPaused && isSlidePlaybackReady) {
        const videoEl = videoRef.current;
        if (
          mediaKind === "video" &&
          isAssetReady &&
          videoEl &&
          Number.isFinite(videoEl.duration) &&
          videoEl.duration > 0 &&
          !videoEl.paused &&
          !activeItem.durationMs
        ) {
          const pct = Math.min(
            (videoEl.currentTime / videoEl.duration) * 100,
            100
          );
          setProgress(pct);
        } else {
          elapsedRef.current += delta;
          const pct = Math.min(
            (elapsedRef.current / effectiveDurationMs) * 100,
            100
          );
          setProgress(pct);

          if (elapsedRef.current >= effectiveDurationMs) {
            goNextSlide();
            return;
          }
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    activeItem.durationMs,
    effectiveDurationMs,
    goNextSlide,
    isAssetReady,
    isPaused,
    isSlidePlaybackReady,
    mediaKind,
    monthIndex,
    safeSlideIndex,
  ]);

  // Desktop keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowRight") {
        if (event.shiftKey) {
          goNextMonth();
        } else {
          goNextSlide();
        }
      } else if (event.key === "ArrowLeft") {
        if (event.shiftKey) {
          goPreviousMonth();
        } else {
          goPreviousSlide();
        }
      } else if (event.key === " ") {
        event.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNextMonth, goNextSlide, goPreviousMonth, goPreviousSlide, onClose]);

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearHoldTimer();
  }, []);

  const resetPointerTracking = () => {
    clearHoldTimer();
    activePointerIdRef.current = null;
    pointerDownAtRef.current = null;
    pointerDownXRef.current = null;
    pointerDownYRef.current = null;
    isHorizontalSwipeRef.current = false;
    setDragOffsetX(0);
    setShowPausePill(false);
    setIsPaused(false);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-story-control='true']")) {
      return;
    }

    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    activePointerIdRef.current = event.pointerId;
    pointerDownAtRef.current = performance.now();
    pointerDownXRef.current = event.clientX;
    pointerDownYRef.current = event.clientY;
    isHorizontalSwipeRef.current = false;
    setIsPaused(true);

    clearHoldTimer();
    holdTimerRef.current = window.setTimeout(() => {
      if (!isHorizontalSwipeRef.current) {
        setShowPausePill(true);
      }
    }, HOLD_PAUSE_DELAY_MS);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (
      activePointerIdRef.current !== event.pointerId ||
      pointerDownXRef.current === null ||
      pointerDownYRef.current === null
    ) {
      return;
    }

    const deltaX = event.clientX - pointerDownXRef.current;
    const deltaY = event.clientY - pointerDownYRef.current;

    if (
      !isHorizontalSwipeRef.current &&
      Math.abs(deltaX) >= SWIPE_LOCK_DISTANCE_PX &&
      Math.abs(deltaX) > Math.abs(deltaY) * 1.15
    ) {
      isHorizontalSwipeRef.current = true;
      clearHoldTimer();
      setShowPausePill(false);

      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors on synthetic pointers
      }
    }

    if (isHorizontalSwipeRef.current) {
      const damped = Math.max(-110, Math.min(110, deltaX * 0.45));
      setDragOffsetX(damped);
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) {
      return;
    }

    const startedAt = pointerDownAtRef.current;
    const downX = pointerDownXRef.current;
    const downY = pointerDownYRef.current;
    const wasHorizontalSwipe = isHorizontalSwipeRef.current;

    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors
    }

    resetPointerTracking();

    if (startedAt === null || downX === null || downY === null) {
      return;
    }

    const deltaX = event.clientX - downX;
    const deltaY = event.clientY - downY;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    const elapsedMs = Math.max(performance.now() - startedAt, 1);
    const velocityX = absX / elapsedMs;

    // 1. Horizontal Swipe -> Switch to Next or Previous Month
    const meetsSwipeDistance =
      absX >= SWIPE_DISTANCE_THRESHOLD_PX && absX > absY * 1.15;
    const meetsSwipeFlick =
      wasHorizontalSwipe &&
      absX >= SWIPE_FLICK_DISTANCE_PX &&
      velocityX >= SWIPE_FLICK_VELOCITY_PX_PER_MS;

    if (meetsSwipeDistance || meetsSwipeFlick) {
      if (deltaX < 0) {
        goNextMonth();
      } else {
        goPreviousMonth();
      }
      return;
    }

    // 2. Long-press Hold (> TAP_MAX_DURATION_MS) -> Resume playing without skipping
    if (
      elapsedMs > TAP_MAX_DURATION_MS ||
      absX > TAP_MAX_MOVEMENT_PX ||
      absY > TAP_MAX_MOVEMENT_PX
    ) {
      return;
    }

    // 3. Quick Tap on Playing Story -> Left third skips back, middle/right skips forward
    const card = cardRef.current;
    if (!card) return;

    const rect = card.getBoundingClientRect();
    const relativeX = event.clientX - rect.left;

    if (relativeX <= rect.width * 0.33) {
      goPreviousSlide();
    } else {
      goNextSlide();
    }
  };

  const handlePointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) {
      return;
    }
    resetPointerTracking();
  };

  const useDirectVideoFallback = fallbackDirectSrcKey === slideKey;
  const mediaRenderSrc =
    mediaKind === "video" && useDirectVideoFallback
      ? activeItem.src
      : effectiveAsset?.objectUrl ||
        (mediaKind === "image"
          ? getCompressedImageFetchUrl(activeItem.src)
          : activeItem.src);

  const posterRenderSrc =
    effectiveAsset?.posterDataUrl ||
    cachedPoster?.objectUrl ||
    (activeItem.poster
      ? getCompressedImageFetchUrl(activeItem.poster)
      : undefined);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-30 flex h-[100dvh] w-full items-center justify-center bg-[#0d0d0d]/85 backdrop-blur-xl sm:p-6"
    >
      {/* 9:16 Mobile Full-Screen / Desktop Centered Glass Story Card */}
      <motion.div
        ref={cardRef}
        initial={{ scale: 0.96, opacity: 0 }}
        animate={{
          scale: 1,
          opacity: 1,
          x: dragOffsetX,
          rotate: dragOffsetX * 0.035,
        }}
        exit={{ scale: 0.96, opacity: 0 }}
        transition={
          dragOffsetX !== 0
            ? { type: "tween", duration: 0.04 }
            : { type: "spring", stiffness: 360, damping: 32 }
        }
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onContextMenu={(e) => e.preventDefault()}
        className="relative flex h-[100dvh] w-full touch-none select-none flex-col justify-between overflow-hidden bg-[#141414] sm:h-[88dvh] sm:max-h-[860px] sm:max-w-[430px] sm:rounded-3xl sm:border sm:border-white/15 sm:shadow-glass"
      >
        {/* Note Card / Photo / Silent Video + Ambient Backdrop */}
        <AnimatePresence mode="sync" custom={monthTransitionDir}>
          <motion.div
            key={slideKey}
            custom={monthTransitionDir}
            initial={{
              opacity: 0,
              x:
                monthTransitionDir === 1
                  ? 56
                  : monthTransitionDir === -1
                  ? -56
                  : 0,
            }}
            animate={{ opacity: 1, x: 0 }}
            exit={{
              opacity: 0,
              x:
                monthTransitionDir === 1
                  ? -56
                  : monthTransitionDir === -1
                  ? 56
                  : 0,
            }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-0"
          >
            {/* Rich Ambient Aurora Underlay */}
            <div
              className="absolute inset-0"
              style={{
                background: `
                  radial-gradient(circle at 22% 24%, ${activeMonth.accentColor}44 0%, transparent 56%),
                  radial-gradient(circle at 78% 70%, ${activeMonth.secondaryAccent}3b 0%, transparent 58%),
                  linear-gradient(165deg, #1b1b1b 0%, #111111 55%, #0d0d0d 100%)
                `,
              }}
            >
              {/* Editorial Heartfelt Note Card (Jan - Mar & Dec Finale note) */}
              {mediaKind === "note" && (
                <div className="flex h-full w-full items-center justify-center px-6">
                  <motion.div
                    initial={{ opacity: 0, y: 14, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                    style={{
                      borderColor: `${activeMonth.accentColor}40`,
                      boxShadow: `0 22px 55px rgba(0, 0, 0, 0.5), 0 0 40px ${activeMonth.accentColor}16`,
                    }}
                    className="relative flex w-full flex-col rounded-3xl border bg-white/[0.05] px-6 py-8 text-left backdrop-blur-xl sm:px-7 sm:py-9"
                  >
                    {activeItem.noteEyebrow && (
                      <span
                        style={{ color: activeMonth.accentColor }}
                        className="text-[10px] font-medium uppercase tracking-[0.25em]"
                      >
                        {activeItem.noteEyebrow}
                      </span>
                    )}

                    {activeItem.noteTitle && (
                      <h3 className="mt-3 text-2xl font-light leading-snug tracking-wide text-white">
                        {activeItem.noteTitle}
                      </h3>
                    )}

                    <div
                      className="my-5 h-px w-14"
                      style={{
                        background: `linear-gradient(90deg, ${activeMonth.accentColor}99, transparent)`,
                      }}
                    />

                    <p className="text-[15px] font-light leading-relaxed text-white/85">
                      {activeItem.caption}
                    </p>
                  </motion.div>
                </div>
              )}

              {/* Inline Christmas loading animation if media is still downloading and no poster is available */}
              {mediaKind !== "note" &&
                !isSlidePlaybackReady &&
                !posterRenderSrc &&
                !isAssetMissing && (
                  <div className="flex h-full w-full items-center justify-center">
                    <ChristmasLoader
                      mode="inline"
                      accentColor={activeMonth.accentColor}
                    />
                  </div>
                )}

              {isAssetMissing && (
                <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
                  <span
                    style={{ color: activeMonth.accentColor }}
                    className="text-6xl font-light tracking-[0.22em] opacity-25"
                  >
                    {activeMonth.shortLabel}
                  </span>
                </div>
              )}
            </div>

            {/* Pre-Decoded Photo Layer */}
            {mediaKind === "image" && isAssetReady && (
              <motion.img
                src={mediaRenderSrc}
                alt={`${activeMonth.monthName} 2026 memory`}
                draggable={false}
                initial={{ scale: 1 }}
                animate={{ scale: isPaused ? undefined : 1.05 }}
                transition={{
                  duration: effectiveDurationMs / 1000 + 0.4,
                  ease: "linear",
                }}
                className="h-full w-full object-cover opacity-100"
              />
            )}

            {/* Instant First-Frame Poster Underlay + Silent H.264 Video Layer */}
            {mediaKind === "video" && isAssetReady && (
              <>
                {posterRenderSrc && (
                  <img
                    src={posterRenderSrc}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}

                <video
                  key={`${slideKey}-${useDirectVideoFallback ? "direct" : "blob"}`}
                  ref={(el) => {
                    videoRef.current = el;
                    if (el) {
                      startSilentVideoPlayback(el, slideKey);
                    }
                  }}
                  src={mediaRenderSrc}
                  poster={posterRenderSrc}
                  muted
                  playsInline
                  autoPlay
                  preload="auto"
                  disablePictureInPicture
                  disableRemotePlayback
                  onLoadedMetadata={(e) => {
                    const vid = e.currentTarget;
                    if (Number.isFinite(vid.duration) && vid.duration > 0) {
                      const durMs = Math.round(vid.duration * 1000);
                      setVideoDurationMap((prev) =>
                        prev[slideKey] === durMs
                          ? prev
                          : { ...prev, [slideKey]: durMs }
                      );
                    }
                    startSilentVideoPlayback(vid, slideKey);
                  }}
                  onLoadedData={(e) => {
                    setReadyVideoKey(slideKey);
                    startSilentVideoPlayback(e.currentTarget, slideKey);
                  }}
                  onCanPlay={(e) => {
                    setReadyVideoKey(slideKey);
                    startSilentVideoPlayback(e.currentTarget, slideKey);
                  }}
                  onPlaying={() => {
                    setReadyVideoKey(slideKey);
                  }}
                  onTimeUpdate={() => {
                    if (!isCurrentVideoReady) {
                      setReadyVideoKey(slideKey);
                    }
                  }}
                  onVolumeChange={(e) => {
                    if (
                      !e.currentTarget.muted ||
                      e.currentTarget.volume !== 0
                    ) {
                      e.currentTarget.muted = true;
                      e.currentTarget.volume = 0;
                    }
                  }}
                  onError={() => {
                    // If blob: playback failed, automatically retry against direct static MP4 URL
                    if (!useDirectVideoFallback && mediaRenderSrc !== activeItem.src) {
                      setFallbackDirectSrcKey(slideKey);
                    } else {
                      // Prevent getting stuck if a device completely lacks video codec support
                      setReadyVideoKey(slideKey);
                    }
                  }}
                  onEnded={() => {
                    if (!activeItem.durationMs) {
                      goNextSlide();
                    }
                  }}
                  className="relative h-full w-full object-cover opacity-100"
                />
              </>
            )}

            {/* Top & Bottom Scrim for Uncompromising Text Legibility */}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-transparent" />
            {mediaKind !== "note" && (
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Top Overlay: Tappable Segmented Progress Bar + Month Header */}
        <div className="relative z-20 px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-5 sm:pt-5">
          <div
            className={`flex w-full ${photos.length > 8 ? "gap-1" : "gap-1.5"}`}
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            {photos.map((photo, idx) => {
              let fillWidth = "0%";
              if (idx < safeSlideIndex) {
                fillWidth = "100%";
              } else if (idx === safeSlideIndex) {
                fillWidth = `${progress}%`;
              }

              return (
                <button
                  key={photo.id}
                  type="button"
                  data-story-control="true"
                  aria-label={`Jump to ${activeMonth.monthName} slide ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMonthTransitionDir(0);
                    onNavigate(monthIndex, idx);
                  }}
                  className="group flex-1 py-2 focus:outline-none"
                >
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-white/25 transition group-hover:h-[4px]">
                    <div
                      className="h-full rounded-full transition-none"
                      style={{
                        width: fillWidth,
                        backgroundColor: "#ffffff",
                        boxShadow: `0 0 8px ${activeMonth.accentColor}`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Story Header Row */}
          <div className="mt-2 flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-medium uppercase tracking-[0.25em] text-white/65">
                  2026 • {monthIndex + 1} / {months.length}
                </span>
                {showPausePill && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/40 px-2 py-0.5 text-[9px] uppercase tracking-[0.18em] text-white/80 backdrop-blur-md">
                    <Pause className="h-2.5 w-2.5" />
                    Paused
                  </span>
                )}
                {isAssetPending && (
                  <span className="rounded-full border border-white/15 bg-black/40 px-2 py-0.5 text-[9px] uppercase tracking-[0.18em] text-white/70 backdrop-blur-md">
                    Loading
                  </span>
                )}
              </div>
              <h2 className="mt-0.5 text-lg font-light tracking-wide text-white sm:text-xl">
                {activeMonth.monthName}
              </h2>
            </div>

            {/* Glassmorphic Close (X) Button — Safe 44px Touch Target */}
            <button
              type="button"
              data-story-control="true"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Close slideshow and return to Christmas tree"
              className="flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white/90 backdrop-blur-xl transition hover:border-white/30 hover:bg-white/[0.15] active:scale-95"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Bottom Caption & Standout Month Pill Badge */}
        <div className="relative z-20 px-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={slideKey}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="flex flex-col items-start gap-2.5"
            >
              {activeMonth.badge && (
                <span
                  style={{
                    borderColor: `${activeMonth.accentColor}66`,
                    backgroundColor: `${activeMonth.accentColor}1a`,
                    color: "#ffffff",
                  }}
                  className="inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.2em] backdrop-blur-xl"
                >
                  {activeMonth.badge}
                </span>
              )}

              {mediaKind !== "note" && (
                <p className="text-base font-light leading-relaxed text-white/95 sm:text-[16px]">
                  {activeItem.caption}
                </p>
              )}

              <div className="flex w-full items-center justify-between pt-1 text-[10px] uppercase tracking-[0.2em] text-white/45">
                <span>
                  {activeItem.dateLabel || `${activeMonth.monthName} 2026`}
                </span>
                <span>
                  Tap skip • Swipe month ({safeSlideIndex + 1}/{photos.length})
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
