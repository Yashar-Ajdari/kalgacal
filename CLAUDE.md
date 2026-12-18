# Kalgacal

A private little website for two people: **Yashar** (me) and **Mariam**. Only the two of us ever log in.
It's romantic, but above all it should feel **calm**.

## Stack

- Vite + React + TypeScript + Tailwind CSS
- Supabase for login and the database
- Vercel for hosting (deploys from GitHub)
- Dev server runs on **port 8080** (`npm run dev`)

## Env vars & security

- Only two env vars, both read via `import.meta.env`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Never** use or ask for the Supabase secret / service_role key or the database password.
- Never commit `.env.local` or any key other than those two.
- Every table has Row Level Security enabled.

## Vibe

Calm, light and soft; never loud or blinding. Pink for Mariam, green for Yashar. A few hearts here and there.

## Features

- **Prayer tracker** (`src/tabs/Prayers.tsx` + `src/tabs/prayers/`, table `prayers`): both of us tick off our five daily prayers (Fajr, Zuhr, Asr, Maghrib, Isha), with Day / Month / Year views that zoom into each other (pinch works on iPhone). Your own prayers are big; the other person's sit smaller underneath, read-only. "Today" is always UK time and turns over at midnight UK time. Each of us has our own start date (`PRAYER_START_DATES` in `src/config.ts`; Yashar 2026-12-13, Mariam 2027-01-01): days before your own start look empty for you and can't be ticked (any older ticks stay saved, just hidden). The tracker begins at the earlier date; the Year view can also look ahead to a start date's year. No ticking future days. Opened by tapping our two prayer mats in the room; the heart where the mats meet fills in (green for Yashar, pink for Mariam) as we each pray today. Religious quotes on each day (table `prayer_quotes`, `004_prayer_quotes.sql`) come later: not shown for now.
- **The prayer mats**: Yashar's (black) and Mariam's (ivory) lie side by side, lined up and never overlapping. The man leads the prayer, so Yashar's sits slightly further forward (in the direction the arches point, i.e. up the room, towards the wall) and Mariam's slightly behind it (nearer the front of the screen). Keep it that way.
- **Our Book**: a growing book of sticky notes placed on random pages.
- **Mini-games**: hidden games that get revealed like little events.
- **"Welcome home" login heart**: a loving animation that plays after logging in.
- **Our Little Home**: the illustrated room you land in after login (`src/home/`). The fridge holds our photobooth strips (private Supabase Storage bucket `photobooth`).
- **Special dates calendar** (not built yet): the wall calendar in the room will one day hold our special dates (days together, anniversaries, memories). It's no longer linked to prayers.

## Inside jokes: never "fix" these

- **"georgeous"** (on the tiny notes hanging from the fairy lights) is spelled that way **on purpose**. It's an inside joke. Keep that exact spelling everywhere and never correct it to "gorgeous".
- The other note says **"butt ahh"**. Also exactly as written.

## How to work with me

- I'm not a developer: explain things simply and tell me exactly what to click or run.
- Database changes: write the SQL to `supabase/migrations/NNN_description.sql`, then tell me where to run it (Supabase → SQL Editor). Wait for me to confirm.
- Run `npm run build` before saying a task is done, and fix any errors.
- Never ask about committing or pushing; I do that myself.
