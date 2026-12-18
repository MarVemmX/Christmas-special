"use client";

import { useEffect, useState } from "react";
import {
  getMediaKind,
  type MediaKind,
  type MonthMemory,
} from "@/data/memories";

export type PreloadAssetStatus = "pending" | "ready" | "missing";

export interface PreloadedAsset {
  src: string;
  kind: MediaKind;
  status: PreloadAssetStatus;
  /** In-memory `blob:` ObjectURL (or verified static URL) for zero-latency playback */
  objectUrl?: string;
  /** Captured first-frame JPEG data URL for video slides so frame 0 renders instantaneously */
  posterDataUrl?: string;
  /** Detected duration (ms) for preloaded video clips */
  videoDurationMs?: number;
}

export interface PreloadProgressSnapshot {
  completed: number;
  total: number;
  percent: number;
  /** True once every month's opening slides (Tier 1) are decoded in RAM */
  isBootReady: boolean;
  /** True once all assets across the entire year have finished pre-downloading */
  isComplete: boolean;
  currentMonthLabel: string;
}

const assetCache = new Map<string, PreloadedAsset>();
const decodedImagePinCache = new Map<string, HTMLImageElement>();
const inflightPromises = new Map<string, Promise<PreloadedAsset>>();

let preloadStarted = false;
const listeners = new Set<(snapshot: PreloadProgressSnapshot) => void>();

interface QueueTask {
  src: string;
  kind: Exclude<MediaKind, "note">;
  monthIndex: number;
  monthName: string;
  isBootCritical: boolean;
}

let pendingQueue: QueueTask[] = [];

let currentSnapshot: PreloadProgressSnapshot = {
  completed: 0,
  total: 0,
  percent: 0,
  isBootReady: false,
  isComplete: false,
  currentMonthLabel: "January",
};

function emitSnapshot(next: PreloadProgressSnapshot) {
  currentSnapshot = next;
  listeners.forEach((listener) => listener(next));
}

const OPTIMIZABLE_RASTER_REGEX = /\.(jpe?g|png|webp|avif)$/i;

/**
 * Builds Next.js's `sharp`-compressed AVIF/WebP image endpoint URL (`w=1080, q=75`).
 */
export function getCompressedImageFetchUrl(src: string): string {
  if (src.startsWith("/") && OPTIMIZABLE_RASTER_REGEX.test(src)) {
    return `/_next/image?url=${encodeURIComponent(src)}&w=1080&q=75`;
  }
  return src;
}

/**
 * Synchronously retrieves a preloaded asset entry if available.
 */
export function getPreloadedAsset(src: string): PreloadedAsset | undefined {
  if (!src) return undefined;
  return assetCache.get(src);
}

function getVideoMimeType(src: string): string {
  if (/\.webm(?:$|[?#])/i.test(src)) return "video/webm";
  if (/\.ogv(?:$|[?#])/i.test(src)) return "video/ogg";
  return "video/mp4";
}

async function preloadSingleImage(src: string): Promise<PreloadedAsset> {
  try {
    const optimizedUrl = getCompressedImageFetchUrl(src);
    let response = await fetch(optimizedUrl, { cache: "force-cache" });

    if (!response.ok && optimizedUrl !== src) {
      response = await fetch(src, { cache: "force-cache" });
    }

    if (!response.ok) {
      const missing: PreloadedAsset = { src, kind: "image", status: "missing" };
      assetCache.set(src, missing);
      return missing;
    }

    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      const missing: PreloadedAsset = { src, kind: "image", status: "missing" };
      assetCache.set(src, missing);
      return missing;
    }

    const objectUrl = URL.createObjectURL(blob);

    const img = new window.Image();
    img.decoding = "async";
    img.src = objectUrl;
    if (typeof img.decode === "function") {
      await img.decode().catch(() => {});
    }
    decodedImagePinCache.set(src, img);

    const ready: PreloadedAsset = {
      src,
      kind: "image",
      status: "ready",
      objectUrl,
    };
    assetCache.set(src, ready);
    return ready;
  } catch {
    const missing: PreloadedAsset = { src, kind: "image", status: "missing" };
    assetCache.set(src, missing);
    return missing;
  }
}

/**
 * Probes a video URL in a muted `<video>` element to extract duration + a crisp first-frame JPEG poster.
 */
function probeVideoAndCapturePoster(url: string): Promise<{
  playable: boolean;
  durationMs?: number;
  posterDataUrl?: string;
}> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.defaultMuted = true;
    video.muted = true;
    video.volume = 0;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");

    let settled = false;
    const finish = (result: {
      playable: boolean;
      durationMs?: number;
      posterDataUrl?: string;
    }) => {
      if (settled) return;
      settled = true;
      video.onloadeddata = null;
      video.onseeked = null;
      video.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
      resolve(result);
    };

    const captureFrame = (): string | undefined => {
      try {
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) return undefined;
        const scale = Math.min(1, 540 / vw);
        const cw = Math.max(2, Math.round(vw * scale));
        const ch = Math.max(2, Math.round(vh * scale));
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");
        if (!ctx) return undefined;
        ctx.drawImage(video, 0, 0, cw, ch);
        return canvas.toDataURL("image/jpeg", 0.82);
      } catch {
        return undefined;
      }
    };

    const timeoutId = window.setTimeout(() => {
      const dur =
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.round(video.duration * 1000)
          : undefined;
      finish({
        playable: video.readyState >= 1,
        durationMs: dur,
        posterDataUrl: video.readyState >= 2 ? captureFrame() : undefined,
      });
    }, 3500);

    video.onloadeddata = () => {
      const dur =
        Number.isFinite(video.duration) && video.duration > 0
          ? Math.round(video.duration * 1000)
          : undefined;

      // Seek 0.08s in if possible to avoid a dark fade-in on frame 0
      if (video.duration > 0.15) {
        video.onseeked = () => {
          window.clearTimeout(timeoutId);
          finish({
            playable: true,
            durationMs: dur,
            posterDataUrl: captureFrame(),
          });
        };
        try {
          video.currentTime = 0.08;
          return;
        } catch {
          // Fall through and capture frame 0 directly
        }
      }

      window.clearTimeout(timeoutId);
      finish({
        playable: true,
        durationMs: dur,
        posterDataUrl: captureFrame(),
      });
    };

    video.onerror = () => {
      window.clearTimeout(timeoutId);
      finish({ playable: false });
    };

    video.src = url;
    video.load();
  });
}

async function preloadSingleVideo(src: string): Promise<PreloadedAsset> {
  try {
    const response = await fetch(src, { cache: "force-cache" });
    if (!response.ok) {
      const missing: PreloadedAsset = { src, kind: "video", status: "missing" };
      assetCache.set(src, missing);
      return missing;
    }

    const arrayBuffer = await response.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      const missing: PreloadedAsset = { src, kind: "video", status: "missing" };
      assetCache.set(src, missing);
      return missing;
    }

    // Explicitly stamp MIME type (`video/mp4`) because `blob:` URLs have no file extension!
    const typedBlob = new Blob([arrayBuffer], {
      type: getVideoMimeType(src),
    });
    const blobUrl = URL.createObjectURL(typedBlob);

    let probe = await probeVideoAndCapturePoster(blobUrl);
    let finalPlayUrl = blobUrl;

    // Fallback to direct cached HTTP URL if browser demuxer prefers range-capable URL
    if (!probe.playable) {
      URL.revokeObjectURL(blobUrl);
      probe = await probeVideoAndCapturePoster(src);
      finalPlayUrl = src;
    }

    if (probe.posterDataUrl) {
      const posterImg = new window.Image();
      posterImg.decoding = "async";
      posterImg.src = probe.posterDataUrl;
      if (typeof posterImg.decode === "function") {
        await posterImg.decode().catch(() => {});
      }
      decodedImagePinCache.set(`${src}::poster`, posterImg);
    }

    const ready: PreloadedAsset = {
      src,
      kind: "video",
      status: "ready",
      objectUrl: finalPlayUrl,
      posterDataUrl: probe.posterDataUrl,
      videoDurationMs: probe.durationMs,
    };
    assetCache.set(src, ready);
    return ready;
  } catch {
    const missing: PreloadedAsset = { src, kind: "video", status: "missing" };
    assetCache.set(src, missing);
    return missing;
  }
}

export function ensureAssetPreloaded(
  src: string,
  kind: MediaKind
): Promise<PreloadedAsset> {
  if (kind === "note" || !src) {
    return Promise.resolve({ src, kind: "note", status: "ready" });
  }

  const existing = assetCache.get(src);
  if (existing && existing.status !== "pending") {
    return Promise.resolve(existing);
  }

  const inflight = inflightPromises.get(src);
  if (inflight) {
    return inflight;
  }

  assetCache.set(src, { src, kind, status: "pending" });

  const promise = (
    kind === "video" ? preloadSingleVideo(src) : preloadSingleImage(src)
  ).finally(() => {
    inflightPromises.delete(src);
  });

  inflightPromises.set(src, promise);
  return promise;
}

export function prioritizeMonthPreload(targetMonthIndex: number): void {
  if (pendingQueue.length <= 1) return;

  pendingQueue.sort((a, b) => {
    const score = (task: QueueTask) => {
      if (task.monthIndex === targetMonthIndex) return 0;
      if (task.monthIndex === targetMonthIndex + 1) return 1;
      if (task.isBootCritical) return 2;
      return 3 + Math.abs(task.monthIndex - targetMonthIndex);
    };
    return score(a) - score(b);
  });
}

export function startPreloadingAllMonths(months: MonthMemory[]): void {
  if (preloadStarted || typeof window === "undefined") {
    return;
  }
  preloadStarted = true;

  fetch("/music/the-blade.mp3", { cache: "force-cache" }).catch(() => {});

  const seen = new Set<string>();
  const tier1: QueueTask[] = [];
  const tier2: QueueTask[] = [];

  for (const month of months) {
    month.photos.forEach((item, slideIdx) => {
      const kind = getMediaKind(item);
      if (kind === "note") {
        return;
      }

      const isBootCritical = slideIdx < 2;
      if (item.src && !seen.has(item.src)) {
        seen.add(item.src);
        const task: QueueTask = {
          src: item.src,
          kind,
          monthIndex: month.index,
          monthName: month.monthName,
          isBootCritical,
        };
        if (isBootCritical) {
          tier1.push(task);
        } else {
          tier2.push(task);
        }
      }

      if (item.poster && !seen.has(item.poster)) {
        seen.add(item.poster);
        const posterTask: QueueTask = {
          src: item.poster,
          kind: "image",
          monthIndex: month.index,
          monthName: month.monthName,
          isBootCritical,
        };
        if (isBootCritical) {
          tier1.push(posterTask);
        } else {
          tier2.push(posterTask);
        }
      }
    });
  }

  pendingQueue = [...tier1, ...tier2];

  const bootTotal = tier1.length;
  const grandTotal = pendingQueue.length;

  if (grandTotal === 0) {
    emitSnapshot({
      completed: 0,
      total: 0,
      percent: 100,
      isBootReady: true,
      isComplete: true,
      currentMonthLabel: "Ready",
    });
    return;
  }

  let bootCompleted = 0;
  let allCompleted = 0;

  emitSnapshot({
    completed: 0,
    total: grandTotal,
    percent: 0,
    isBootReady: bootTotal === 0,
    isComplete: false,
    currentMonthLabel: pendingQueue[0].monthName,
  });

  const CONCURRENCY = 6;

  const runWorker = async () => {
    while (pendingQueue.length > 0) {
      const task = pendingQueue.shift();
      if (!task) break;

      await ensureAssetPreloaded(task.src, task.kind);
      allCompleted += 1;
      if (task.isBootCritical) {
        bootCompleted += 1;
      }

      const isBootReady = bootCompleted >= bootTotal;
      const bootPercent =
        bootTotal > 0
          ? Math.min(100, Math.round((bootCompleted / bootTotal) * 100))
          : 100;

      emitSnapshot({
        completed: allCompleted,
        total: grandTotal,
        percent: isBootReady ? 100 : bootPercent,
        isBootReady,
        isComplete: allCompleted >= grandTotal,
        currentMonthLabel: task.monthName,
      });
    }
  };

  const workers = Array.from(
    { length: Math.min(CONCURRENCY, grandTotal) },
    () => runWorker()
  );

  Promise.all(workers).then(() => {
    emitSnapshot({
      completed: grandTotal,
      total: grandTotal,
      percent: 100,
      isBootReady: true,
      isComplete: true,
      currentMonthLabel: "Ready",
    });
  });
}

export function useMediaPreloader(months: MonthMemory[]): PreloadProgressSnapshot {
  const [snapshot, setSnapshot] =
    useState<PreloadProgressSnapshot>(currentSnapshot);

  useEffect(() => {
    listeners.add(setSnapshot);
    startPreloadingAllMonths(months);
    setSnapshot(currentSnapshot);

    return () => {
      listeners.delete(setSnapshot);
    };
  }, [months]);

  return snapshot;
}
