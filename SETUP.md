# QuestScroll — Setup Guide

A real Next.js + Supabase app. No dummy data anywhere — every screen reads
and writes the database.

## 1. Install

```bash
unzip questscroll-nextjs.zip
cd questscroll
npm install
```

## 2. Supabase setup

1. Go to supabase.com → create a project (free tier is fine).
2. Open **SQL Editor** → paste the entire contents of `supabase_schema.sql`
   → Run. This creates every table, the auto-profile trigger, and all
   Row Level Security policies in one shot.
3. Go to **Settings → API** → copy the **Project URL** and **anon public** key.
4. Copy `.env.local.example` to `.env.local` and fill in those two values:

```bash
cp .env.local.example .env.local
```

5. (Optional, for Google login) Go to **Authentication → Providers → Google**,
   enable it, and add your Google OAuth Client ID/Secret from the
   Google Cloud Console.

## 3. Run locally

```bash
npm run dev
```

Open http://localhost:3000 — you'll land on the login page. Sign up with a
real email/password (or Google, if configured) and you're in. There is no
seeded data; your dashboard starts completely empty until you create plans
or add friends yourself.

## 4. PDF parsing — how it actually works

The `/api/parse-pdf` route does NOT just dump raw text into one blob. It:
- Reads every text item's x/y position from the PDF using `pdfjs-dist`
- Groups items into visual rows by y-coordinate
- Detects column boundaries within a row by measuring horizontal gaps
  (a big jump in x signals a new table column, e.g. "Topic" | "Subtopics")
- Detects headings by font-size jumps, numbering patterns ("Chapter 2",
  "1.3"), or short ALL-CAPS lines
- Builds sections (headings) with nested topics（table cells/body lines)

This is heuristic — it handles most syllabus-style PDFs and simple tables
well, but very unusual layouts (merged cells, multi-column page layouts,
scanned/image-only PDFs) may need cleanup afterward, or you can use the
"Type Topics" text-paste option instead for those cases.

## 5. Deploy to Vercel

```bash
git init
git add .
git commit -m "Initial QuestScroll"
# create a repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/questscroll.git
git push -u origin main
```

Then on vercel.com:
1. New Project → Import your GitHub repo
2. Add the same two environment variables from `.env.local`
3. Deploy

Finally, back in Supabase → **Authentication → URL Configuration**, add
your live Vercel URL (e.g. `https://questscroll.vercel.app`) to the
allowed redirect URLs so login/OAuth works in production.

## Project structure

```
app/
  page.tsx                 → Login/signup (your uploaded design)
  dashboard/page.tsx        → Stats, XP bar, quest list (real data)
  plans/page.tsx             → Plan list + create options
  plans/create/page.tsx       → PDF upload / text input forms
  plan/[id]/page.tsx           → Checklist with live toggle + XP
  friends/page.tsx              → Search, requests, guild list
  api/parse-pdf/route.ts          → Position-aware PDF table parser
components/
  layout/Navbar.tsx
  ChatModal.tsx               → Realtime chat between friends
lib/supabase.ts                 → All DB queries in one place
hooks/useAuth.ts                  → Session state hook
supabase_schema.sql                 → Run this once in Supabase SQL Editor
```

## Verified

This project was built and run through `npm run build` successfully —
every route compiles, all TypeScript checks pass. You still need your own
Supabase project credentials to actually run it (the build test used
placeholder values).
