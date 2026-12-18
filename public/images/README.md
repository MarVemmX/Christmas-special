# Month Photos & Media Directory (`public/images`)

Drop your vertical (`9:16` portrait recommended) `.jpg`, `.webp`, `.png` photos (or `.mp4` / `.webm` silent videos) into this folder matching the `src` paths in `data/memories.ts`:

- `jan-1.jpg`, `jan-2.jpg`
- `feb-1.jpg`, `feb-2.jpg`
- ...
- `dec-1.jpg`, `dec-2.jpg`

### Fast Loading & Compression
1. **Runtime AVIF/WebP Compression:** Next.js + `sharp` automatically serves optimized `1080px` (`q=80`) AVIF/WebP versions of your photos and pre-decodes them into memory before opening the tree.
2. **On-Disk Batch Compression:** Run `npm run compress-media` anytime after adding large camera files to compress photos and videos in-place (`public/images` & `public/videos`) while preserving crisp quality.
