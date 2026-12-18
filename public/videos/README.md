# Silent Story Videos Directory (`public/videos`)

Drop your vertical (`9:16` portrait recommended) `.mp4` or `.webm` clips into this folder (or `public/images/`) and add them to any month's `photos` array in `data/memories.ts`:

```ts
{
  id: "jul-video-1",
  src: "/videos/jul-1.mp4", // Auto-detected as a silent video!
  caption: "Warm summer nights we never wanted to end.",
  dateLabel: "July 2026",
}
```

### Automatic Silent Playback & Compression
- **Always Muted:** Every video in `WrappedStory` plays **strictly without audio** (`muted`, `volume = 0`) so your looping Christmas soundtrack (`/music/christmas-theme.mp3`) plays smoothly without interruption.
- **High-Quality Compression:** Run `npm run compress-media` after dropping in raw phone photos/videos to shrink file sizes (`1080x1920` max, audio stripped `-an`, `+faststart` MP4 header) while keeping crisp retina quality.
- **Pre-downloaded:** All videos and photos are pre-fetched into memory while the Christmas loading animation plays so they start on frame 1 with zero blank screen.
