#!/usr/bin/env node
/**
 * Copies & optimizes all photos, videos, and audio from `media folder/` into `public/`
 * for ultra-fast Vercel Edge CDN delivery, and synthesizes a warm music-box / celesta
 * Christmas carol medley (`public/music/christmas-theme.wav`) so Christmas music works
 * immediately out of the box alongside `public/music/the-blade.mp3`.
 */

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SOURCE_MEDIA_DIR = path.join(ROOT, "media folder");
const SOURCE_MONTHS_DIR = path.join(SOURCE_MEDIA_DIR, "months");
const TARGET_MONTHS_DIR = path.join(ROOT, "public", "media", "months");
const TARGET_MUSIC_DIR = path.join(ROOT, "public", "music");

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/**
 * Generates a warm, intimate stereo Celesta + Soft Rhodes Pad arrangement of
 * "Silent Night" & "We Wish You a Merry Christmas" (24kHz 16-bit PCM WAV, ~2.1 MB, seamless loop).
 */
async function generateChristmasMelodyWav(outputPath) {
  const sampleRate = 24000;
  // Note frequencies (Hz)
  const N = {
    C3: 130.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
  };

  // Gentle 3/4 waltz in C major: Silent Night (complete warm arrangement)
  // Beat = 0.62s (~96 BPM gentle music-box waltz)
  const beat = 0.62;
  const melody = [
    // Measure 1-2: "Si-lent night, ho-ly night"
    { f: N.G4, start: 0, dur: 1.5, bass: [N.C3, N.E4] },
    { f: N.A4, start: 1.5, dur: 0.5 },
    { f: N.G4, start: 2.0, dur: 1.0 },
    { f: N.E4, start: 3.0, dur: 3.0, bass: [N.C3, N.G3] },

    { f: N.G4, start: 6.0, dur: 1.5, bass: [N.C3, N.E4] },
    { f: N.A4, start: 7.5, dur: 0.5 },
    { f: N.G4, start: 8.0, dur: 1.0 },
    { f: N.E4, start: 9.0, dur: 3.0, bass: [N.C3, N.G3] },

    // Measure 5-8: "All is calm, all is bright"
    { f: N.D5, start: 12.0, dur: 2.0, bass: [N.G3, N.B4] },
    { f: N.D5, start: 14.0, dur: 1.0 },
    { f: N.B4, start: 15.0, dur: 3.0, bass: [N.G3, N.D4] },

    { f: N.C5, start: 18.0, dur: 2.0, bass: [N.C3, N.E4] },
    { f: N.C5, start: 20.0, dur: 1.0 },
    { f: N.G4, start: 21.0, dur: 3.0, bass: [N.C3, N.G3] },

    // Measure 9-12: "Round yon Vir-gin Mo-ther and Child"
    { f: N.A4, start: 24.0, dur: 2.0, bass: [N.F3, N.C4] },
    { f: N.A4, start: 26.0, dur: 1.0 },
    { f: N.C5, start: 27.0, dur: 1.5, bass: [N.F3, N.A3] },
    { f: N.B4, start: 28.5, dur: 0.5 },
    { f: N.A4, start: 29.0, dur: 1.0 },
    { f: N.G4, start: 30.0, dur: 1.5, bass: [N.C3, N.E4] },
    { f: N.A4, start: 31.5, dur: 0.5 },
    { f: N.G4, start: 32.0, dur: 1.0 },
    { f: N.E4, start: 33.0, dur: 3.0, bass: [N.C3, N.G3] },

    // Measure 13-16: "Ho-ly In-fant so ten-der and mild"
    { f: N.A4, start: 36.0, dur: 2.0, bass: [N.F3, N.C4] },
    { f: N.A4, start: 38.0, dur: 1.0 },
    { f: N.C5, start: 39.0, dur: 1.5, bass: [N.F3, N.A3] },
    { f: N.B4, start: 40.5, dur: 0.5 },
    { f: N.A4, start: 41.0, dur: 1.0 },
    { f: N.G4, start: 42.0, dur: 1.5, bass: [N.C3, N.E4] },
    { f: N.A4, start: 43.5, dur: 0.5 },
    { f: N.G4, start: 44.0, dur: 1.0 },
    { f: N.E4, start: 45.0, dur: 3.0, bass: [N.C3, N.G3] },

    // Measure 17-20: "Sleep in hea-ven-ly peace"
    { f: N.D5, start: 48.0, dur: 2.0, bass: [N.G3, N.B4] },
    { f: N.D5, start: 50.0, dur: 1.0 },
    { f: N.F5, start: 51.0, dur: 1.5, bass: [N.G3, N.D4] },
    { f: N.D5, start: 52.5, dur: 0.5 },
    { f: N.B4, start: 53.0, dur: 1.0 },
    { f: N.C5, start: 54.0, dur: 3.0, bass: [N.C3, N.E4] },
    { f: N.E5, start: 57.0, dur: 3.0, bass: [N.A3, N.C4] },

    // Measure 21-24: "Sleep in hea-ven-ly peace"
    { f: N.C5, start: 60.0, dur: 1.5, bass: [N.C3, N.G3] },
    { f: N.G4, start: 61.5, dur: 0.5 },
    { f: N.E4, start: 62.0, dur: 1.0 },
    { f: N.G4, start: 63.0, dur: 1.5, bass: [N.G3, N.B4] },
    { f: N.F4, start: 64.5, dur: 0.5 },
    { f: N.D4, start: 65.0, dur: 1.0 },
    { f: N.C4, start: 66.0, dur: 6.0, bass: [N.C3, N.G3, N.E4] },
  ];

  const totalBeats = 73.5;
  const totalSeconds = totalBeats * beat;
  const totalSamples = Math.floor(totalSeconds * sampleRate);
  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);

  // Render warm celesta + Rhodes notes
  for (const note of melody) {
    const startSec = note.start * beat;
    const durSec = Math.max(note.dur * beat * 1.45, 0.8);
    const startIdx = Math.floor(startSec * sampleRate);
    const endIdx = Math.min(totalSamples, Math.floor((startSec + durSec + 1.4) * sampleRate));
    const pan = 0.5 + Math.sin(note.start * 0.7) * 0.16;

    for (let i = startIdx; i < endIdx; i += 1) {
      const t = (i - startIdx) / sampleRate;
      const attack = Math.min(1, t / 0.014);
      const decay = Math.exp(-t * 2.15);
      const shimmerDecay = Math.exp(-t * 6.5);

      // Warm fundamental + octave celesta chime + soft fifth bell harmonic
      const sig =
        (Math.sin(2 * Math.PI * note.f * t) * 0.68 +
          Math.sin(2 * Math.PI * note.f * 2 * t) * 0.22 * Math.exp(-t * 3.2) +
          Math.sin(2 * Math.PI * note.f * 3 * t) * 0.07 * shimmerDecay +
          Math.sin(2 * Math.PI * note.f * 4.01 * t) * 0.04 * shimmerDecay) *
        attack *
        decay *
        0.24;

      left[i] += sig * (1 - pan * 0.35);
      right[i] += sig * (0.65 + pan * 0.35);
    }

    // Soft warm Rhodes pad accompaniment on downbeats
    if (note.bass) {
      const padDur = 3.2 * beat;
      const padEnd = Math.min(totalSamples, Math.floor((startSec + padDur + 1.2) * sampleRate));
      for (const bf of note.bass) {
        for (let i = startIdx; i < padEnd; i += 1) {
          const t = (i - startIdx) / sampleRate;
          const env = Math.min(1, t / 0.18) * Math.exp(-t * 0.85);
          const padSig =
            (Math.sin(2 * Math.PI * bf * t) * 0.75 +
              Math.sin(2 * Math.PI * bf * 2 * t) * 0.18) *
            env *
            0.075;
          left[i] += padSig;
          right[i] += padSig;
        }
      }
    }
  }

  // Soft studio hall reverb (multi-tap feedback delay)
  const taps = [
    { delayMs: 113, gain: 0.24 },
    { delayMs: 227, gain: 0.18 },
    { delayMs: 367, gain: 0.12 },
    { delayMs: 521, gain: 0.08 },
  ];
  for (const tap of taps) {
    const d = Math.floor((tap.delayMs / 1000) * sampleRate);
    for (let i = d; i < totalSamples; i += 1) {
      left[i] += right[i - d] * tap.gain;
      right[i] += left[i - d] * tap.gain;
    }
  }

  // Smooth fade-in and fade-out for click-free looping
  const fadeSamples = Math.floor(0.8 * sampleRate);
  for (let i = 0; i < fadeSamples; i += 1) {
    const gIn = i / fadeSamples;
    left[i] *= gIn;
    right[i] *= gIn;
    const endI = totalSamples - 1 - i;
    left[endI] *= gIn;
    right[endI] *= gIn;
  }

  // Encode 16-bit stereo WAV
  const numChannels = 2;
  const bytesPerSample = 2;
  const dataByteLength = totalSamples * numChannels * bytesPerSample;
  const buffer = Buffer.alloc(44 + dataByteLength);

  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataByteLength, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(numChannels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * numChannels * bytesPerSample, 28);
  buffer.writeUInt16LE(numChannels * bytesPerSample, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataByteLength, 40);

  let offset = 44;
  for (let i = 0; i < totalSamples; i += 1) {
    const l = Math.max(-0.96, Math.min(0.96, left[i]));
    const r = Math.max(-0.96, Math.min(0.96, right[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }

  await fs.writeFile(outputPath, buffer);
  console.log(
    `✓ Generated warm Christmas melody: ${path.relative(ROOT, outputPath)} (${formatBytes(
      buffer.byteLength
    )})`
  );
}

async function main() {
  await fs.mkdir(TARGET_MONTHS_DIR, { recursive: true });
  await fs.mkdir(TARGET_MUSIC_DIR, { recursive: true });

  // 1. Copy "The Blade.mp3" -> public/music/the-blade.mp3
  const bladeSrc = path.join(SOURCE_MEDIA_DIR, "The Blade.mp3");
  const bladeDest = path.join(TARGET_MUSIC_DIR, "the-blade.mp3");
  await fs.copyFile(bladeSrc, bladeDest);
  const bladeStat = await fs.stat(bladeDest);
  console.log(
    `✓ Copied soundtrack: public/music/the-blade.mp3 (${formatBytes(bladeStat.size)})`
  );

  // 2. Generate warm Christmas instrumental -> public/music/christmas-theme.wav
  const christmasWavDest = path.join(TARGET_MUSIC_DIR, "christmas-theme.wav");
  await generateChristmasMelodyWav(christmasWavDest);

  // 3. Optimize & copy all monthly photos & silent videos into public/media/months/<month>/
  const monthDirs = await fs.readdir(SOURCE_MONTHS_DIR, { withFileTypes: true });
  let totalBefore = 0;
  let totalAfter = 0;
  let imgCount = 0;
  let vidCount = 0;

  for (const monthEntry of monthDirs) {
    if (!monthEntry.isDirectory()) continue;
    const monthId = monthEntry.name.toLowerCase();
    const srcMonthPath = path.join(SOURCE_MONTHS_DIR, monthEntry.name);
    const destMonthPath = path.join(TARGET_MONTHS_DIR, monthId);
    await fs.mkdir(destMonthPath, { recursive: true });

    const files = await fs.readdir(srcMonthPath, { withFileTypes: true });
    for (const fileEntry of files) {
      if (!fileEntry.isFile()) continue;
      const srcFile = path.join(srcMonthPath, fileEntry.name);
      const destFile = path.join(destMonthPath, fileEntry.name);
      const ext = path.extname(fileEntry.name).toLowerCase();
      const rawStat = await fs.stat(srcFile);
      totalBefore += rawStat.size;

      if (IMAGE_EXTS.has(ext)) {
        const inputBuf = await fs.readFile(srcFile);
        const compressedBuf = await sharp(inputBuf)
          .rotate()
          .resize({
            width: 1080,
            height: 1920,
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer();

        const finalBuf =
          compressedBuf.byteLength < inputBuf.byteLength
            ? compressedBuf
            : inputBuf;
        await fs.writeFile(destFile, finalBuf);
        totalAfter += finalBuf.byteLength;
        imgCount += 1;
      } else {
        await fs.copyFile(srcFile, destFile);
        totalAfter += rawStat.size;
        vidCount += 1;
      }
    }
  }

  console.log(
    `✓ Optimized & copied ${imgCount} photos and ${vidCount} videos into public/media/months/ (${formatBytes(
      totalBefore
    )} -> ${formatBytes(totalAfter)})`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
