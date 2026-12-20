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

- **Prayer tracker** (`src/tabs/Prayers.tsx` + `src/tabs/prayers/`, table `prayers`): each of us ticks off our five daily prayers (Fajr, Zuhr, Asr, Maghrib, Isha), with Day / Month / Year views that zoom into each other (pinch works on iPhone). It must never make anyone feel bad or compared: each of us only sees our own prayers, and nothing looks like a score, a missed day or a gap (no counts, no legend, no empty dots; just a little heart once all five are done). Under the Day view, "Share with wife" (Yashar) / "Share with husband" (Mariam) is off by default (table `prayer_sharing`, `006_prayer_sharing.sql`); when it's on, the other person sees your prayers smaller underneath theirs in the Day view, read-only. If someone hasn't shared, the other sees nothing of theirs at all, not even a "not shared" message. This is handled in the app only (the database still lets us both read both). "Today" is always UK time and turns over at midnight UK time. Each of us has our own start date (`PRAYER_START_DATES` in `src/config.ts`; Yashar 2026-12-13, Mariam 2027-01-01): days before your own start look empty for you and can't be ticked (any older ticks stay saved, just hidden). The tracker begins at the earlier date; the Year view can also look ahead to your own start date's year. No ticking future days. Opened by tapping our two prayer mats in the room. Religious quotes on each day (table `prayer_quotes`, `004_prayer_quotes.sql`) come later: not shown for now.
- **The prayer mats**: Yashar's (black) and Mariam's (ivory) lie side by side, lined up and never overlapping. The man leads the prayer, so Yashar's sits slightly further forward (in the direction the arches point, i.e. up the room, towards the wall) and Mariam's slightly behind it (nearer the front of the screen). Keep it that way. They're just prayer mats: the gold heart where they meet is part of the pattern and never fills in, glows or shows anyone's prayers.
- **Our Book**: a growing book of sticky notes placed on random pages.
- **Mini-games**: hidden games that get revealed like little events.
- **"Welcome home" login heart**: a loving animation that plays after logging in. The heart is always pink, whoever logs in. It ends with our front door swinging inwards (it stays behind its frame, seen only through the doorway).
- **Our Little Home**: the illustrated room you land in after login (`src/home/`). The fridge holds our photobooth strips (private Supabase Storage bucket `photobooth`).
- **Together calendar** (`src/tabs/Together.tsx` + `src/tabs/together/`, data in `src/lib/together.ts`, table `together_days`, `005_together_days.sql`): opened by tapping the wall calendar in the room. Month and Year views that zoom into each other just like the prayer tracker (pinch works on iPhone). Month: days we were together are blue (days in a row join up into a ribbon), extra special days get a red heart. Tap one or several days to choose them, or drag across a few (mouse held down on a laptop; on iPhone hold a day for a moment, then slide, so a quick sideways swipe still changes the month), then mark them Together / Special; with just one day chosen, its little journal entry (free text or bullet points) is there too. Year: the whole year at a glance; tap a month to open it. It starts on the day we met, 7 Aug 2025 (`MET` in `src/config.ts`): nothing before it, and the days before it in that month look faded. Shared: we both see and edit everything, and it syncs live between our phones. Not linked to prayers. Kept simple on purpose; we'll grow it over time.

## Inside jokes: never "fix" these

- **"georgeous"** (on the tiny notes hanging from the fairy lights) is spelled that way **on purpose**. It's an inside joke. Keep that exact spelling everywhere and never correct it to "gorgeous".
- The other note says **"butt ahh"**. Also exactly as written.

## How to work with me

- I'm not a developer: explain things simply and tell me exactly what to click or run.
- Database changes: write the SQL to `supabase/migrations/NNN_description.sql`, then tell me where to run it (Supabase → SQL Editor). Wait for me to confirm.
- Run `npm run build` before saying a task is done, and fix any errors.
- Never ask about committing or pushing; I do that myself.
