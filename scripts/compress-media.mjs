#!/usr/bin/env node
/**
 * High-Quality Media Compressor (`npm run compress-media`)
 *
 * - Photos (`public/images`): Uses `sharp` (MozJPEG / WebP, max 1080x1920, EXIF auto-orient)
 *   to shrink multi-megabyte camera photos by ~80-95% with visually lossless retina clarity.
 * - Videos (`public/videos` & `public/images`): Uses `ffmpeg` (if installed) to strip audio (`-an`),
 *   cap resolution at 1080p portrait, encode crisp H.264 (`-crf 22`), and add `-movflags +faststart`
 *   for instant mobile streaming.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";

const ROOT_DIR = process.cwd();
const MEDIA_DIRS = [
  path.join(ROOT_DIR, "public", "images"),
  path.join(ROOT_DIR, "public", "videos"),
];

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const VIDEO_EXTS = new Set([".mp4", ".mov", ".m4v", ".webm"]);

const MAX_WIDTH = 1080;
const MAX_HEIGHT = 1920;

function formatKB(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function hasFfmpeg() {
  const check = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  return check.status === 0;
}

async function listFiles(dir) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isFile())
      .map((e) => path.join(dir, e.name));
  } catch {
    return [];
  }
}

async function compressImage(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const originalBuffer = await fs.readFile(filePath);
  const originalSize = originalBuffer.byteLength;

  let pipeline = sharp(originalBuffer).rotate().resize({
    width: MAX_WIDTH,
    height: MAX_HEIGHT,
    fit: "inside",
    withoutEnlargement: true,
  });

  if (ext === ".jpg" || ext === ".jpeg") {
    pipeline = pipeline.jpeg({
      quality: 84,
      mozjpeg: true,
      chromaSubsampling: "4:2:0",
    });
  } else if (ext === ".webp") {
    pipeline = pipeline.webp({ quality: 84, effort: 5 });
  } else if (ext === ".png") {
    pipeline = pipeline.png({ compressionLevel: 9, adaptiveFiltering: true });
  }

  const outputBuffer = await pipeline.toBuffer();

  // Only overwrite if compression actually reduced file size
  if (outputBuffer.byteLength < originalSize * 0.97) {
    await fs.writeFile(filePath, outputBuffer);
    const savedPct = Math.round(
      (1 - outputBuffer.byteLength / originalSize) * 100
    );
    console.log(
      `✓ Image compressed: ${path.relative(ROOT_DIR, filePath)} (${formatKB(
        originalSize
      )} -> ${formatKB(outputBuffer.byteLength)}, -${savedPct}%)`
    );
  } else {
    console.log(
      `• Image already optimal: ${path.relative(ROOT_DIR, filePath)} (${formatKB(
        originalSize
      )})`
    );
  }
}

async function compressVideo(filePath, ffmpegAvailable) {
  const relPath = path.relative(ROOT_DIR, filePath);
  if (!ffmpegAvailable) {
    console.log(
      `⚠ Skipped video ${relPath}: ffmpeg not found on PATH. Install via \`winget install Gyan.FFmpeg\` to auto-compress videos & strip audio.`
    );
    return;
  }

  const statBefore = await fs.stat(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const targetPath =
    ext === ".mov" || ext === ".m4v"
      ? filePath.slice(0, -ext.length) + ".mp4"
      : filePath;
  const tempPath = `${targetPath}.tmp.mp4`;

  const args = [
    "-y",
    "-i",
    filePath,
    "-an", // Strip audio stream completely (silent story playback + smaller size)
    "-vf",
    `scale='min(${MAX_WIDTH},iw)':'min(${MAX_HEIGHT},ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2`,
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    "22",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    tempPath,
  ];

  const result = spawnSync("ffmpeg", args, { stdio: "inherit" });
  if (result.status !== 0) {
    await fs.rm(tempPath, { force: true });
    console.error(`✗ Failed to compress video: ${relPath}`);
    return;
  }

  const statAfter = await fs.stat(tempPath);
  if (targetPath !== filePath || statAfter.size < statBefore.size * 0.98) {
    await fs.rename(tempPath, targetPath);
    if (targetPath !== filePath) {
      await fs.rm(filePath, { force: true });
    }
    const savedPct = Math.round((1 - statAfter.size / statBefore.size) * 100);
    console.log(
      `✓ Silent video optimized: ${path.relative(ROOT_DIR, targetPath)} (${formatKB(
        statBefore.size
      )} -> ${formatKB(statAfter.size)}, -${savedPct}%)`
    );
  } else {
    await fs.rm(tempPath, { force: true });
    console.log(
      `• Video already optimal: ${relPath} (${formatKB(statBefore.size)})`
    );
  }
}

async function main() {
  const ffmpegAvailable = hasFfmpeg();
  let processed = 0;

  for (const dir of MEDIA_DIRS) {
    const files = await listFiles(dir);
    for (const filePath of files) {
      const ext = path.extname(filePath).toLowerCase();
      if (IMAGE_EXTS.has(ext)) {
        await compressImage(filePath);
        processed += 1;
      } else if (VIDEO_EXTS.has(ext)) {
        await compressVideo(filePath, ffmpegAvailable);
        processed += 1;
      }
    }
  }

  if (processed === 0) {
    console.log(
      "No photos or videos found in public/images or public/videos yet. Drop your media files in and run `npm run compress-media` anytime!"
    );
  } else {
    console.log(`\nFinished checking ${processed} media file(s).`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
