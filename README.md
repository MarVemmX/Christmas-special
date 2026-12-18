# Interactive 2026 Christmas Wrapped

A mobile-first, dark-mode glassmorphic **"2026 Year in Review / Spotify Wrapped"** Christmas gift web app built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Lucide React**, **Supabase**, and **Nodemailer (Gmail SMTP)** — ready for free hosting on **Vercel**.

---

## Quick Setup Checklist

### 1. Drop in Your Media Assets
- **Background Music:** Place your MP3 track at:
  ```
  public/music/christmas-theme.mp3
  ```
- **Monthly Photos:** Place your portrait (`9:16` recommended) photos inside `public/images/` (e.g., `jan-1.jpg`, `feb-1.jpg`, ..., `dec-2.jpg`) and edit captions, badges, or photo lists in:
  ```
  data/memories.ts
  ```
- **Christmas Wish Text:** Customize `CHRISTMAS_FINALE_COPY` at the top of `data/memories.ts`.

---

### 2. Run the Supabase SQL Schema
Open your **Supabase Dashboard -> SQL Editor** and run [`supabase/schema.sql`](./supabase/schema.sql) to create the `gift_responses` table with Row Level Security (RLS) policies for anonymous reply inserts and daily keep-alive count queries.

---

### 3. Generate a 16-Character Gmail App Password
Because Google requires OAuth2 or an App Password instead of your normal account password for SMTP:
1. Enable **2-Step Verification** on your Google Account (`https://myaccount.google.com/security`).
2. Visit **App Passwords** (`https://myaccount.google.com/apppasswords`).
3. Create an App Password (e.g., `"Christmas Wrapped 2026"`) and copy the 16-character code.

---

### 4. Configure Environment Variables
Copy `.env.example` to `.env.local` for local testing, and add the same variables in **Vercel Dashboard -> Project Settings -> Environment Variables**:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SECRET_KEY=sb_secret_...
GMAIL_USER=your_gmail_address@gmail.com
GMAIL_APP_PASSWORD=your_16_char_gmail_app_password
NOTIFY_EMAIL=your_gmail_address@gmail.com
CRON_SECRET=optional_random_secret_string
```

---

### 5. Local Development & Vercel Deployment
```bash
npm install
npm run dev
```
Deploy to **Vercel (Hobby / Free Tier)**. [`vercel.json`](./vercel.json) automatically schedules `GET /api/ping` daily at `09:00 UTC` (`0 9 * * *`) to keep your free-tier Supabase database active and email `"Server is active (5-day ping)"` every 5th day of the year (`dayOfYear % 5 === 0`).
